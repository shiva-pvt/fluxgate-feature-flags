# FluxGate Feature Flags

<p align="left">
  <img src="https://img.shields.io/badge/Domain-Progressive_Delivery-0EA5E9?style=flat-square" alt="Progressive Delivery"/>
  <img src="https://img.shields.io/badge/Node.js-20%2B_ESM-339933?style=flat-square" alt="Node.js"/>
  <img src="https://img.shields.io/badge/License-MIT-10B981?style=flat-square" alt="MIT"/>
</p>

**FluxGate** evaluates feature rollouts with **SHA-256 sticky percentage bucketing** (`0.01%` granularity), attribute targeting rules, and instant kill switches.

```mermaid
flowchart LR
  Ctx["User Context + Flag Key"] --> Kill{"Kill Switch?"}
  Kill -->|Off| Off["defaultVariant"]
  Kill -->|On| Rules{"Targeting Rule Match?"}
  Rules -->|Yes| RuleVar["Rule Variant"]
  Rules -->|No| Hash["SHA-256 Sticky Bucket"]
```

## Quickstart

```bash
npm test
```
