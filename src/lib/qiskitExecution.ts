// The backend appends the simulation of the circuit after this line, but only if the
// model contains a measurement.
const SIMULATION = /^' --- EXECUTION ---'\r?$/m;

/** Reason why the generated Qiskit code cannot be executed, null if it can. */
export function qiskitExecutionProblem(code: string): string | null {
  if (!SIMULATION.test(code)) {
    return "The model needs a measurement to be executed.";
  }
  if (code.includes("Note: External ")) {
    return "The model has inputs without a value.";
  }
  return null;
}

/**
 * Qiskit code for Qunicorn, which executes the circuit in the variable `circuit` on the
 * selected device. The simulation contained in the generated code is therefore left out.
 */
export function toQunicornQiskit(code: string): string {
  const circuit = code
    .split(SIMULATION)[0]
    .replace(/^from qiskit_aer import .*\r?\n/m, "");
  return `${circuit.trimEnd()}\ncircuit = qc\n`;
}
