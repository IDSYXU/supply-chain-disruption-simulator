# Methodology

This simulator is a compact scenario-analysis model. It is not intended to forecast a real supply chain; it is intended to show how disruption logic can be represented in a transparent and reproducible way.

## Network

The supply chain is represented as a directed graph:

```text
Tier 2 suppliers -> Assembly plants -> Port hub -> Distribution centers
```

Each node has:

- region
- role
- capacity
- cost index
- lead time
- risk score
- inventory days

Each edge has:

- source node
- target node
- dependency share
- transit days

## Scenario Shock

A scenario selects one or more target nodes. The initial direct impact is:

```text
direct impact = severity * scenario exposure * node risk adjustment
```

The model then reduces this direct impact through two mitigation mechanisms:

```text
inventory shield = f(base inventory days + extra inventory buffer)
substitute shield = f(alternative sourcing coverage)
```

So the direct node impact is:

```text
node direct impact =
  direct shock * (1 - inventory shield - substitute shield) + residual risk drag
```

All impact values are bounded between 0 and 1.

## Propagation

Impact propagates from upstream nodes to downstream nodes through dependency links:

```text
propagated impact =
  source impact
  * dependency share
  * (1 - target inventory protection)
  * (1 - alternative sourcing effect)
```

The model runs several propagation passes to approximate multi-step network effects.

## Capacity Loss

Capacity loss is derived from node impact and reduced by alternative sourcing:

```text
capacity loss = node impact * (1 - sourcing mitigation)
```

Terminal distribution-center capacity loss is used to estimate service level.

## Delay

Added delay is a function of scenario delay, node impact, transit dependency, and expedite spending:

```text
added delay =
  node impact * scenario base delay * (1 - expedite effect)
```

Downstream nodes can also inherit delay through transit links.

## Cost Increase

Cost increase is estimated from:

- scenario cost multiplier
- node impact
- node cost index
- expedite pressure
- spot-buy exposure
- freight exposure
- inventory mitigation

The dashboard separates these into four visible cost drivers:

- Expedite
- Spot buy
- Inventory
- Freight

## Recovery Curve

Recovery time is estimated from disruption duration, terminal capacity loss, and expedite mitigation:

```text
recovery days =
  duration * (baseline recovery factor + terminal capacity loss) * (1 - expedite effect)
```

The weekly recovery curve approaches a 95% service-level threshold as mitigation and elapsed time increase.

## Interpretation

The model is deliberately transparent. The goal is to support structured reasoning:

- Which node is most exposed?
- How much does inventory reduce disruption propagation?
- Does alternative sourcing reduce service loss more than expedite spending?
- Which cost driver dominates under each scenario?
- How long does the network take to return to acceptable service?

For academic work, the model can be extended into a simulation experiment by varying scenario severity, network concentration, inventory policy, and sourcing diversification.
