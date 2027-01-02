import { ExecutionResult } from "@/types";

export const getMessageFromExecutionResult = (result: ExecutionResult): string => {
  if (result.error) {
    return result.error;
  }
  // Only return the "rows affected" message if there are no raw results to display
  if (result.affectedRows && (!result.rawResult || result.rawResult.length === 0)) {
    return `${result.affectedRows} rows affected.`;
  }
  return "";
};

// Cell values come from the database driver as JSON: a boolean or an object (json/jsonb, array)
// is not valid cell content for the table, which renders `true`/`false` as an empty cell and throws on an object.
export const formatCellValue = (value: any) => {
  return typeof value === "boolean" || (typeof value === "object" && value !== null) ? JSON.stringify(value) : value;
};
