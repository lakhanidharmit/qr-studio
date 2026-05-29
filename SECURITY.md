# Security Policy

## Supported Versions

Only the latest published release receives security fixes.

| Version | Supported |
| ------- | --------- |
| Latest  | Yes       |
| Older   | No        |

## Reporting a Vulnerability

**Please do not open a public GitHub issue for security vulnerabilities.**

Report security issues privately via GitHub:
[Security Advisories](../../security/advisories/new)

Include as much detail as possible:
- A description of the vulnerability and its potential impact
- Steps to reproduce
- Browser and extension version
- Any proof-of-concept code or screenshots

You will receive a response within **7 days**. If the issue is confirmed, a fix
will be released as soon as possible and you will be credited in the release
notes (unless you prefer to remain anonymous).

## Scope

This is a browser extension with the following permissions:
`activeTab`, `clipboardRead`, `clipboardWrite`, `scripting`, `tabs`

Security issues of interest include (but are not limited to):
- Privilege escalation via the extension APIs
- Cross-site scripting (XSS) via decoded QR content
- Arbitrary URL navigation without user interaction
- Sensitive data leakage through page visual collection
