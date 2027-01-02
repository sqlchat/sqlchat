const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Client } = require("pg");
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS" } });
const newConnector = require("../src/lib/connectors/postgres").default;

// Use a disposable database owned by the test user, with CREATE access to public.
// Each test removes only what it creates.
test("PostgreSQL schemas preserve column comments", { skip: !process.env.SQLCHAT_TEST_POSTGRES_URL }, async () => {
  const url = new URL(process.env.SQLCHAT_TEST_POSTGRES_URL);
  const client = new Client({ connectionString: url.toString() });
  const suffix = `${process.pid}_${Date.now()}`;
  const schemas = [`comments_${suffix}`, `comments " ${suffix}`];
  const publicTable = `uncommented_${suffix}`;
  const quote = (name) => `"${name.replace(/"/g, '""')}"`;
  const text = "Customer's address\\unit\n第二行 */ --";
  await client.connect();
  try {
    for (const schema of schemas) {
      await client.query(`CREATE SCHEMA ${quote(schema)}`);
      await client.query(`CREATE TABLE ${quote(schema)}.items (removed text, value text, plain integer)`);
      await client.query(`ALTER TABLE ${quote(schema)}.items DROP COLUMN removed`);
    }
    await client.query(`COMMENT ON COLUMN ${quote(schemas[0])}.items.value IS 'First schema'`);
    const { rows: comments } = await client.query("SELECT format('COMMENT ON COLUMN %I.items.value IS %L', $1::text, $2::text) AS sql", [
      schemas[1],
      text,
    ]);
    await client.query(comments[0].sql);
    await client.query(`CREATE VIEW ${quote(schemas[1])}.item_view AS SELECT value FROM ${quote(schemas[1])}.items`);
    await client.query(`COMMENT ON COLUMN ${quote(schemas[1])}.item_view.value IS 'View comment'`);
    await client.query(`ALTER TABLE ${quote(schemas[1])}.items ADD COLUMN "quoted column" text`);
    await client.query(`COMMENT ON COLUMN ${quote(schemas[1])}.items."quoted column" IS 'Quoted column'`);
    await client.query(`CREATE TABLE public.${quote(publicTable)} (id integer NOT NULL)`);

    const connector = newConnector({
      host: url.hostname,
      port: url.port || "5432",
      username: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.slice(1),
    });
    const result = await connector.getTableSchema(url.pathname.slice(1));
    const structure = (schema, table) => result.find((item) => item.name === schema).tables.find((item) => item.name === table).structure;
    const first = structure(schemas[0], "items");
    const second = structure(schemas[1], "items");
    assert.ok(first.includes("IS 'First schema';"));
    assert.ok(!second.includes("First schema"));
    assert.ok(second.includes("items.\"quoted column\" IS 'Quoted column';"));
    assert.equal((second.match(/COMMENT ON COLUMN/g) || []).length, 2);
    assert.ok(structure(schemas[1], "item_view").includes("IS 'View comment';"));
    assert.equal(structure("public", publicTable), `CREATE TABLE "${publicTable}" (\nid INTEGER NOT NULL\n);`);

    // Replay the emitted statements to verify identifier and literal escaping.
    await client.query(`COMMENT ON COLUMN ${quote(schemas[1])}.items.value IS NULL`);
    const commentSql = second.slice(second.indexOf("COMMENT ON COLUMN"));
    await client.query(commentSql);
    const { rows } = await client.query(
      "SELECT col_description(c.oid, a.attnum) AS description FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid WHERE n.nspname = $1 AND c.relname = 'items' AND a.attname = 'value'",
      [schemas[1]]
    );
    assert.equal(rows[0].description, text);
  } finally {
    try {
      for (const schema of schemas) await client.query(`DROP SCHEMA IF EXISTS ${quote(schema)} CASCADE`);
      await client.query(`DROP TABLE IF EXISTS public.${quote(publicTable)}`);
    } finally {
      await client.end();
    }
  }
});

test("PostgreSQL execute handles several statements", { skip: !process.env.SQLCHAT_TEST_POSTGRES_URL }, async () => {
  const url = new URL(process.env.SQLCHAT_TEST_POSTGRES_URL);
  const database = url.pathname.slice(1);
  const table = `execute_${process.pid}_${Date.now()}`;
  const connector = newConnector({
    host: url.hostname,
    port: url.port || "5432",
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  });
  const execute = (statement) => connector.execute(database, statement);
  try {
    assert.deepEqual(await execute(`CREATE TABLE ${table} (id integer); INSERT INTO ${table} VALUES (1), (2);`), {
      rawResult: [],
      affectedRows: 2,
    });
    // The rows of a query are returned whether it comes before or after the other statements.
    assert.deepEqual((await execute(`INSERT INTO ${table} VALUES (3); SELECT id FROM ${table} ORDER BY id;`)).rawResult, [
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
    assert.deepEqual((await execute("SELECT 1 AS a; SELECT 2 AS b;")).rawResult, [{ a: 1 }]);
    // Rows read by a query do not count as affected.
    assert.deepEqual(await execute(`SELECT id FROM ${table} WHERE false; SELECT id FROM ${table};`), { rawResult: [], affectedRows: 0 });
    // Rows returned by a write do count.
    assert.deepEqual(await execute(`SELECT id FROM ${table} WHERE false; UPDATE ${table} SET id = id RETURNING id;`), {
      rawResult: [],
      affectedRows: 3,
    });
    assert.deepEqual(await execute(`BEGIN; UPDATE ${table} SET id = id; DELETE FROM ${table} WHERE id = 3; COMMIT;`), {
      rawResult: [],
      affectedRows: 4,
    });

    // A single statement keeps its result.
    assert.deepEqual(await execute(`SELECT id FROM ${table} ORDER BY id;`), { rawResult: [{ id: 1 }, { id: 2 }], affectedRows: undefined });
    assert.deepEqual(await execute(`UPDATE ${table} SET id = id;`), { rawResult: [], affectedRows: 2 });
  } finally {
    const client = new Client({ connectionString: url.toString() });
    await client.connect();
    await client.query(`DROP TABLE IF EXISTS ${table}`);
    await client.end();
  }
});

test("PostgreSQL execute returns date and timestamp values as text", { skip: !process.env.SQLCHAT_TEST_POSTGRES_URL }, async () => {
  const url = new URL(process.env.SQLCHAT_TEST_POSTGRES_URL);
  const database = url.pathname.slice(1);
  const connector = newConnector({
    host: url.hostname,
    port: url.port || "5432",
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  });
  const select = `SELECT '2026-12-31'::date AS d, '2026-12-31 23:30:00'::timestamp AS ts, '2027-01-01 00:00:00+05:30'::timestamptz AS tstz,
    '{2026-12-31,NULL}'::date[] AS ds, '{"2026-12-31 23:30:00"}'::timestamp[] AS tss`;
  const expected = [
    {
      d: "2026-12-31",
      ts: "2026-12-31 23:30:00",
      tstz: "2026-12-31T18:30:00.000Z",
      ds: ["2026-12-31", null],
      tss: ["2026-12-31 23:30:00"],
    },
  ];
  // Compare what the API sends, which is the result as JSON.
  const execute = async (statement) => JSON.parse(JSON.stringify((await connector.execute(database, statement)).rawResult));
  const timeZone = process.env.TZ;
  // The values were shifted only when the server was outside UTC, which CI is not.
  process.env.TZ = "Asia/Kolkata";
  try {
    assert.deepEqual(await execute(select), expected);
    // node-postgres reads the results of later statements separately.
    assert.deepEqual(await execute(`SET search_path TO public; ${select}`), expected);
  } finally {
    if (timeZone === undefined) delete process.env.TZ;
    else process.env.TZ = timeZone;
  }
});
