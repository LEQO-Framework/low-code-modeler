# Domain Profiles

Domain profiles adapt Qonstruct to an application domain by adding domain-specific blocks. They can be created and loaded in the **Domain Profile** dialog, or loaded from a shared repository.

## Load profiles from a repository

Set the raw base URL of a publicly accessible repository in `.env`:

```env
VITE_DOMAIN_PROFILES_URL=https://raw.githubusercontent.com/<owner>/<repo>/main
```

The **Domain Profile** dialog then provides the option **Load from Repository**, where a domain and revision can be selected. If the variable is not set, the option is hidden.

## Repository structure

The repository is a static file tree and does not need a backend. It can be hosted with GitHub Raw, GitHub Pages, another raw Git hosting service, or a static file server.

```text
index.json
<directory>/<version>.json
```

`index.json` describes the available domains and revisions:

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
