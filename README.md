# Qonstruct – Quantum Low-Code Modeler

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

**Design quantum applications by connecting blocks instead of writing code.** Qonstruct turns your model into OpenQASM 3, Qiskit, or an executable workflow, and runs it on simulators and quantum computers.

![Qonstruct with a quantum circuit on the canvas](docs/images/qonstruct.png)

[Quick Start](#quick-start) · [Transform and Execute](#transform-and-execute) · [Advanced Setup](docs/setup.md) · [Development](#development) · [Citation](#citation)

## Features

| | |
|---|---|
| **Model visually** | Drag and drop blocks from gates to complete algorithms, and reuse them as templates |
| **Work together** | Edit models collaboratively |
| **Get AI support** | Generate models from a description, or find suitable quantum algorithms for a problem |
| **Transform and execute** | Create OpenQASM 3, Qiskit, or workflows, and execute them with the connected services |
| **Adapt to your domain** | Add domain-specific blocks with [domain profiles](docs/domain-profiles.md), and integrate [pattern solutions](docs/setup.md#pattern-integration) |
| **Import and export** | Open OpenQASM code, and save models as JSON or diagrams |

Dark mode and touch devices are supported as well.

## Quick Start

You need [Docker](https://www.docker.com/) and Git.

**1. Get the code**

```bash
git clone https://github.com/LEQO-Framework/low-code-modeler.git
cd low-code-modeler
```

**2. Create your configuration**

```bash
cp .env.example .env
```

The defaults work for a local setup. Tokens (GitHub, OpenAI, Mistral) are only needed for the corresponding features. Never commit your `.env`.

**3. Start Qonstruct**

```bash
docker compose up --build
```

Open **http://localhost:4242** and start modeling. The **?** menu in the toolbar offers guided tutorials.

## Transform and Execute

Click **Model Transformation**, select a target, and find the result in the **History**.

| Target | Use it to | Execute it with |
|---|---|---|
| **OpenQASM 3** | run a single quantum circuit | Qunicorn, included in the Quick Start |
| **Qiskit** | run the circuit as Qiskit code, or continue in Python | Qunicorn, after [enabling Qiskit](docs/setup.md#execute-qiskit-code), or your own Python installation |
| **Workflow** | combine circuits with classical tasks, e.g. Python or machine learning | Camunda; Python services also need [OpenTOSCA](docs/setup.md#execute-workflows-with-python-services-opentosca), clustering blocks need [QHAna](docs/setup.md#execute-workflows-with-clustering-blocks-qhana) |

Not every block can be transformed into every target. Targets that are not available for your model are disabled, with the reason shown in the dialog.

## Development

You need [Node.js](https://nodejs.org/) 22 or newer and [pnpm](https://pnpm.io/). Create the `.env` as described above, then run:

```bash
pnpm install
pnpm dev              # http://localhost:4242
```

| Command | Purpose |
|---|---|
| `pnpm test` | Run the tests |
| `pnpm exec oxlint .` | Run the linter, also executed for pull requests to `main` |
| `pnpm build` | Check the types and create a production build |

<details>
<summary>Project structure</summary>

```text
├── src/                                 # Modeling logic and validation
├── public/                              # Public assets
├── backend/                             # Collaboration backend
├── docker/                              # Winery with initial TOSCA definitions, QHAna with plugins, Qunicorn settings
├── docs/                                # Advanced setup and domain profiles
├── docker-compose.yml                   # Docker setup (profiles "opentosca" and "qhana")
├── docker-compose.qiskit.yml            # Enables the execution of Qiskit code
├── docker-compose.override.example.yml  # Template for local Docker settings
├── .env.example                         # Template for .env
└── THIRD_PARTY_LICENSES                 # Third-party licenses and dependencies
```

</details>

## Citation

If you use Qonstruct, please cite this paper:

```bibtex
@inproceedings{Stiliadou2026_QuantumLowCode,
    Title         = {{Low-Code Quantum Algorithm Modeling and Execution for Hybrid Cloud Environments}},
    Author        = {Stiliadou, Lavinia and Barzen, Johanna and B{\"u}hler, Fabian and Georg, Daniel and Stiliadou, Sharon{-}Naemi},
    Year          = 2026,
    Booktitle     = {Proceedings of the 16\textsuperscript{th} International Conference on Cloud Computing and Services Science (CLOSER 2026)},
    Publisher     = {SciTePress},
    Pages         = {159--170},
    projects      = {QUORUM4H},
}
```

## Disclaimer of Warranty

Unless required by applicable law or agreed to in writing, Licensor provides the Work (and each Contributor provides its
Contributions) on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied, including,
without limitation, any warranties or conditions of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
PARTICULAR PURPOSE. You are solely responsible for determining the appropriateness of using or redistributing the Work
and assume any risks associated with Your exercise of permissions under this License.

## Haftungsausschluss

Dies ist ein Forschungsprototyp. Die Haftung für entgangenen Gewinn, Produktionsausfall, Betriebsunterbrechung,
entgangene Nutzungen, Verlust von Daten und Informationen, Finanzierungsaufwendungen sowie sonstige Vermögens- und
Folgeschäden ist, außer in Fällen von grober Fahrlässigkeit, Vorsatz und Personenschäden, ausgeschlossen.
