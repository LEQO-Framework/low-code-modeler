import { expect, test } from "vitest";
import { qiskitExecutionProblem, toQunicornQiskit } from "./qiskitExecution";

const circuit = "from qiskit import QuantumCircuit\n";
const code = `${circuit}from qiskit_aer import AerSimulator
qc = QuantumCircuit()
' --- EXECUTION ---'
simulator = AerSimulator()
`;

test("only sends the circuit to Qunicorn", () => {
  expect(toQunicornQiskit(code)).toBe(
    `${circuit}qc = QuantumCircuit()\ncircuit = qc\n`,
  );
});

test("requires a measurement and values for all inputs", () => {
  expect(qiskitExecutionProblem(code)).toBeNull();
  expect(qiskitExecutionProblem(circuit)).toContain("measurement");
  expect(
    qiskitExecutionProblem(`${code}'Note: External parameter bindings'`),
  ).toContain("inputs");
});
