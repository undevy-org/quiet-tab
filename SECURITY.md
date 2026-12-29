# Security Policy

## Supported versions

The latest released version receives security fixes. This is a small, single-purpose
browser extension; older versions are not maintained.

## Reporting a vulnerability

Please do not put the details of a security problem into a public issue.
Open an [issue](https://github.com/undevy-org/quiet-tab/issues) that says only that
you have a security report, and the maintainer will give you a private channel.

Include enough detail to reproduce the issue. You can expect an initial response
within a reasonable time, and coordinated disclosure once a fix is available.

## Scope

Relevant areas for this extension:

- Cross-site scripting via rendered favorite labels or custom icon URLs.
- Leakage or corruption of locally persisted favorites or weather state.

The extension has no backend, no content scripts, no remote code, and no
broad host permissions; it only reads Open-Meteo's public, keyless weather,
air-quality, and geocoding endpoints, and Nominatim (OpenStreetMap) for
reverse geocoding when the user activates **use your location**. Its one
`declarativeNetRequestWithHostAccess` rule only sets the `User-Agent` header on
requests to Nominatim that the extension itself makes (`initiatorDomains` is the
pinned extension id); it does not apply to requests from web pages.
