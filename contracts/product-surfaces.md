# Contratos de producto planificados

Owner: C01 (perímetro) y E01 (presentación); contrato de planificación, sin afirmar endpoints o persistencia implementados.

### match_summary

```json
{"type":"object","properties":{"matchId":{"type":"string"},"seasonId":{"type":["string","null"]},"sourceUrl":{"type":["string","null"]},"observedAt":{"type":["string","null"]},"coverage":{"type":"string","enum":["verified","partial","unavailable"]}},"required":["matchId","seasonId","sourceUrl","observedAt","coverage"],"additionalProperties":false}
```

Identidad y cobertura acompañan el dato. Este esquema no reemplaza el modelo deportivo existente ni autoriza datos nuevos.

### editorial_item

```json
{"type":"object","properties":{"originalUrl":{"type":"string"},"language":{"type":"string"},"source":{"type":"string"},"publishedAt":{"type":["string","null"]},"imagePermission":{"type":"string","enum":["known","pending","none"]}},"required":["originalUrl","language","source","publishedAt","imagePermission"],"additionalProperties":false}
```

### community_gate

```json
{"type":"object","properties":{"publicWritingEnabled":{"const":false},"authContractApproved":{"type":"boolean"},"moderationReady":{"type":"boolean"},"productionAuthorization":{"const":false}},"required":["publicWritingEnabled","authContractApproved","moderationReady","productionAuthorization"],"additionalProperties":false}
```

El gate permanece cerrado en esta planificación. Cambiarlo exige una decisión explícita del dueño y pruebas del perímetro real; no se sustituye por un flag del cliente.
