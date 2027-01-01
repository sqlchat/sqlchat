import { Client, ClientConfig, QueryResult, types } from "pg";
import { Connection, ExecutionResult, Table, Schema } from "@/types";
import { Connector } from "..";

const systemSchemas =
  "'information_schema', 'pg_catalog', 'pg_toast', '_timescaledb_cache', '_timescaledb_catalog', '_timescaledb_internal', '_timescaledb_config', 'timescaledb_information', 'timescaledb_experimental'";

const systemTables = "'_prisma_migrations'";

// node-postgres reads date and timestamp values in the server's time zone, which shifts them once sent as UTC JSON.
// So they are kept as PostgreSQL's text, and their arrays (1182, 1115) are read like text[] (1009).
const getTypeParser = (oid: number) => {
  if (oid === types.builtins.DATE || oid === types.builtins.TIMESTAMP) {
    return String;
  }
  return types.getTypeParser(oid === 1182 || oid === 1115 ? 1009 : oid);
};

const newPostgresClient = async (connection: Connection) => {
  const clientConfig: ClientConfig = {
    host: connection.host,
    port: Number(connection.port),
    user: connection.username,
    password: connection.password,
    database: connection.database,
    application_name: "sqlchat",
  };
  if (connection.ssl) {
    clientConfig.ssl = {
      ca: connection.ssl?.ca,
      cert: connection.ssl?.cert,
      key: connection.ssl?.key,
    };
  } else {
    clientConfig.ssl = {
      rejectUnauthorized: false,
    };
  }

  let client = new Client(clientConfig);

  if (connection.ssl) {
    await client.connect();
  } else {
    try {
      await client.connect();
    } catch (error) {
      // Because node-postgres didn't implement `sslmode: preferred`. So first try to connect via SSL, otherwise connect via non-SSL.
      // Connecting postgres via non-ssl requires `clientConfig.ssl` is undefined. ref: https://github.com/sqlchat/sqlchat/issues/108
      if (error instanceof Error && error.message.includes("The server does not support SSL connections")) {
        clientConfig.ssl = undefined;
        client = new Client(clientConfig);
        await client.connect();
      } else {
        throw error;
      }
    }
  }
  return client;
};

const testConnection = async (connection: Connection): Promise<boolean> => {
  const client = await newPostgresClient(connection);
  await client.end();
  return true;
};

const execute = async (connection: Connection, databaseName: string, statement: string): Promise<any> => {
  connection.database = databaseName;
  const client = await newPostgresClient(connection);
  // Set on the query: node-postgres ignores the client's `types` for every statement after the first.
  const result: QueryResult | QueryResult[] = await client.query({
    text: statement,
    types: { getTypeParser: getTypeParser as typeof types.getTypeParser },
  });
  await client.end();

  // node-postgres returns one result per statement when there is more than one. Like the SQL Server connector, show the
  // first result set. If it has no rows, the total number of rows written by the statements is shown instead.
  if (Array.isArray(result)) {
    const changes = result.filter(({ command }) => ["INSERT", "UPDATE", "DELETE", "MERGE"].includes(command));
    return {
      rawResult: result.find(({ fields }) => fields.length > 0)?.rows || [],
      affectedRows: changes.reduce((total, { rowCount }) => total + (rowCount || 0), 0),
    };
  }

  const { rows, rowCount } = result;
  const executionResult: ExecutionResult = {
    rawResult: rows,
    affectedRows: rowCount,
  };
  // For those SELECT statement, we should set the affectedRows to undefined.
  if (executionResult.rawResult.length === rowCount) {
    executionResult.affectedRows = undefined;
  }
  return executionResult;
};

const getDatabases = async (connection: Connection): Promise<string[]> => {
  const client = await newPostgresClient(connection);
  if (connection.database) {
    await client.end();
    return [connection.database];
  }

  const { rows } = await client.query(`SELECT datname FROM pg_database;`);
  await client.end();
  const databaseList = [];
  for (const row of rows) {
    if (row["datname"]) {
      databaseList.push(row["datname"]);
    }
  }
  await client.end();
  return databaseList;
};

const getTableSchema = async (connection: Connection, databaseName: string): Promise<Schema[]> => {
  connection.database = databaseName;
  const client = await newPostgresClient(connection);
  const { rows } = await client.query(
    `SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema NOT IN (${systemSchemas}) AND table_name NOT IN (${systemTables}) AND (table_type='BASE TABLE' or table_type='VIEW') AND table_catalog=$1;`,
    [databaseName]
  );

  const schemaList: Schema[] = [];
  for (const row of rows) {
    if (row["table_name"]) {
      const schema = schemaList.find((schema) => schema.name === row["table_schema"]);
      if (schema) {
        schema.tables.push({ name: row["table_name"] as string, structure: "" } as Table);
      } else {
        schemaList.push({
          name: row["table_schema"],
          tables: [{ name: row["table_name"], structure: "" } as Table],
        });
      }
    }
  }

  for (const schema of schemaList) {
    for (const table of schema.tables) {
      const { rows: result } = await client.query(
        `SELECT cols.column_name, cols.data_type, cols.is_nullable,
          CASE WHEN description.description IS NOT NULL THEN
            pg_catalog.format('COMMENT ON COLUMN %I.%I.%I IS %L;',
              cols.table_schema, cols.table_name, cols.column_name, description.description)
          END AS column_comment
        FROM information_schema.columns AS cols
        JOIN pg_catalog.pg_namespace AS namespace ON namespace.nspname = cols.table_schema
        JOIN pg_catalog.pg_class AS relation ON relation.relnamespace = namespace.oid AND relation.relname = cols.table_name
        LEFT JOIN pg_catalog.pg_description AS description
          ON description.objoid = relation.oid
          AND description.classoid = 'pg_catalog.pg_class'::regclass
          AND description.objsubid = cols.ordinal_position
        WHERE cols.table_name=$1 AND cols.table_schema=$2
        ORDER BY cols.ordinal_position;`,
        [table.name, schema.name]
      );
      const columnList = [];
      // TODO(steven): transform it to standard schema string.
      for (const row of result) {
        columnList.push(
          `${row["column_name"]} ${row["data_type"].toUpperCase()} ${String(row["is_nullable"]).toUpperCase() === "NO" ? "NOT NULL" : ""}`
        );
      }

      let fullTableName = schema.name == "public" ? `"${table.name}"` : `"${schema.name}"."${table.name}"`;
      const columnComments = result.map((row) => row["column_comment"]).filter((comment) => comment !== null);
      table.structure = [`CREATE TABLE ${fullTableName} (\n${columnList.join(",\n")}\n);`, ...columnComments].join("\n");
    }
  }

  await client.end();
  return schemaList;
};

const newConnector = (connection: Connection): Connector => {
  return {
    testConnection: () => testConnection(connection),
    execute: (databaseName: string, statement: string) => execute(connection, databaseName, statement),
    getDatabases: () => getDatabases(connection),
    getTableSchema: (databaseName: string) => getTableSchema(connection, databaseName),
  };
};

export default newConnector;
