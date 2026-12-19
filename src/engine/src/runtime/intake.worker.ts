import { readFileSync } from "node:fs";
import { intake, invalidRequest } from "../intake/intake";
import { DataError } from "../intake/validation";

function readRequest(): unknown {
  const bytes = readFileSync(0);
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return invalidRequest();
  }
}
try {
  console.log(JSON.stringify(intake(readRequest())));
} catch (error) {
  if (!(error instanceof DataError)) throw error;
  console.log(JSON.stringify(error.details));
}
