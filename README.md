# Quantum Low-Code Modeler – Qonstruct

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

Qonstruct is a collaborative low-code modeling environment for designing, transforming, and executing quantum applications.

It provides a visual modeling interface that allows users to create quantum application models without manually implementing every underlying technical detail. Qonstruct integrates domain profiles, reusable pattern solutions, AI-assisted model generation, and backend services to support the development and execution of quantum applications.

## Features

- **Visual low-code modeling**  
  Create and edit quantum application models using an intuitive graphical modeling environment.

- **Collaborative modeling**  
  Work collaboratively on models through the integrated collaboration backend.

- **Quantum application execution**  
  Transform models into executable quantum workflows or quantum circuits and interact with connected execution services.

- **AI-assisted model generation**  
  Generate low-code models from natural-language descriptions.

- **Algorithm detection**  
  Analyze natural-language descriptions to identify suitable low-code modeling models.

- **Domain profiles**  
  Define, load, and manage domain-specific modeling constructs and reusable profiles.

- **Pattern integration**  
  Create, update, and inspect pattern solutions associated with quantum applications.

- **User Templates**  
  Create and manage reusable templates to extend the modeling environment.

- **OpenQASM support**  
  Import OpenQASM representations directly into the modeling environment.

- **JSON and diagram import/export**  
  Import and export models using supported JSON and diagram formats.

- **Dark mode and touch support**  
  Switch between light and dark mode in the toolbar. On touch devices, tap or drag palette blocks onto the canvas, long-press for the context menu, and use the multi-select button on the canvas instead of Shift + Click.

## Requirements

Before running Qonstruct locally, make sure the following software is installed:

- [Node.js](https://nodejs.org/) 22.x or newer
- [pnpm](https://pnpm.io/)
- [Docker](https://www.docker.com/)

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/LEQO-Framework/low-code-modeler.git
cd low-code-modeler
```

### 2. Create your `.env`

The configuration is read from `.env`, which is not checked in. Create it from the
template:

```bash
# Linux / macOS
cp .env.example .env
```

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
# Windows (cmd): copy .env.example .env
```

The defaults point to `localhost` and work for a local setup. Tokens (GitHub,
OpenAI, Mistral) are optional and only needed for the corresponding features. Keep
them in `.env` only and never commit them.

### 3. Start Qonstruct with Docker

To start Qonstruct together with its Docker-based services, run:

```bash
docker compose up --build
```

#### Optional: OpenTOSCA ecosystem

Executing workflows that contain Python services requires the OpenTOSCA ecosystem
(OpenTOSCA Container, Winery, OpenTOSCA UI, the engines and a Docker-in-Docker engine
the services are deployed into). These services are part of the `opentosca` profile
and are only started on request:

```bash
docker compose --profile opentosca up --build
```

The deployed services reach Camunda, Winery and the OpenTOSCA Container through the
published ports of the host. Therefore, set the IP address of your machine (not
`localhost`) in `.env` before starting:

```env
VITE_HOST_IP=<your-ip>
PUBLIC_HOSTNAME=<your-ip>
```

| Service             | URL                          |
|---------------------|------------------------------|
| Winery              | http://localhost:8093/winery |
| OpenTOSCA Container | http://localhost:1337        |
| OpenTOSCA UI        | http://localhost:8088        |

#### Optional: QHAna

Executing workflows that contain clustering blocks requires the
[QHAna plugin runner](https://github.com/UST-QuAntiL/qhana-plugin-runner) (a server and
a worker with the clustering plugins). These services are part of the `qhana` profile
and are only started on request:

```bash
docker compose --profile qhana up --build
```

Camunda reaches QHAna through the published port of the host. Therefore, enter the IP
address of your machine (not `localhost`) as `IP Adresse` when starting a workflow in
Camunda, and keep the default plugin port `5005`.

| Service       | URL                            |
|---------------|--------------------------------|
| QHAna plugins | http://localhost:5005/plugins/ |

#### Optional: Local settings

Local settings can be placed in `docker-compose.override.yml`, which is loaded
automatically by Docker Compose and is not checked in. 

The template builds the LEQO backend from a local clone next to this repository
(`../leqo-backend`) instead of using the published image, and always starts the
OpenTOSCA ecosystem, so `--profile opentosca` is not needed. After changes to the
backend, rebuild it with:

```bash
docker compose up -d --build leqo-backend
```

The template uses `profiles: !reset []`, which requires Docker Compose v2.18 or newer.

### 4. Open Qonstruct

Once the application has started, open the following URL in your browser:

```text
http://localhost:4242
```

### Local Development

Alternatively, Qonstruct can be started directly using the local development environment.

From the Qonstruct project root, create your `.env` (if not done yet) and install the dependencies:

```bash
# Linux / macOS
cp .env.example .env
```

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
# Windows (cmd): copy .env.example .env
```

```bash
pnpm install
```

Then start the development server:

```bash
npm run dev
```

The application is available at:

```text
http://localhost:4242
```

## Domain Profiles

Qonstruct supports loading domain profiles directly from a shared repository.

To enable repository-based domain profiles, set the following environment variable to the raw base URL of a publicly accessible repository:

```env
VITE_DOMAIN_PROFILES_URL=https://raw.githubusercontent.com/<owner>/<repo>/main
```

Once configured, the **Domain Profile** dialog provides a **Load from Repository** option. Users can select a domain and revision and load the corresponding profile directly into Qonstruct.

### Repository Structure

The domain profile repository is a static file tree and does not require a dedicated backend.

```text
index.json
<directory>/<version>.json
```

The `index.json` file describes the available domains and revisions:

```json
{
  "domains": [
    {
      "name": "Example Domain",
      "directory": "example",
      "versions": ["1.0.0", "1.1.0"],
      "latest": "1.1.0"
    }
  ]
}
```

Each profile contains the corresponding domain model, including its blocks grouped by category.

The repository can be hosted using:

- GitHub Raw
- GitHub Pages
- Another raw Git hosting service
- A static file server

If `VITE_DOMAIN_PROFILES_URL` is not configured, repository-based domain profiles are disabled and the corresponding UI option is hidden.

## Linting

Qonstruct uses **Oxlint** for static analysis.

Oxlint is included as a development dependency and is installed automatically with the project dependencies.

Run Oxlint using pnpm:

```bash
pnpm exec oxlint .
```

Alternatively, using npm:

```bash
npm install
npx oxlint .
```

The linting configuration is located in:

```text
oxlint.config.ts
```

Oxlint is also executed automatically by GitHub Actions for pull requests targeting `main`.

## Pattern Integration

Qonstruct can be used to create and update pattern solutions and to visualize the underlying quantum computing patterns of an algorithm.

Full pattern integration requires the following services:

- Database
- QC-Atlas
- Pattern Atlas API
- Pattern Atlas UI

The required services can be started using the Docker setup provided by the **QuantME Use Cases** repository:

[QuantME Use Cases – Docker Setup](https://github.com/UST-QuAntiL/QuantME-UseCases/tree/fix/2025-icse-docker/2025-icse/docker)

## Project Structure

```text
├── src/                    # Modeling logic and validation
├── public/                 # Public assets
├── backend/                # Collaboration backend
├── docker/                 # Docker images (Winery with initial TOSCA definitions, QHAna with plugins)
├── oxlint.config.ts        # Oxlint configuration
├── Dockerfile              # Docker image definition
├── docker-compose.yml      # Docker setup (profiles "opentosca" and "qhana")
├── docker-compose.override.example.yml  # Template for local Docker settings
├── .env.example            # Template for .env (copy to .env)
└── THIRD_PARTY_LICENSES    # Third-party licenses and dependencies
```

## Usage

If you use this repo then cite this paper:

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
