# TRAXELIA — Implementation Roadmap (Fase H)

Orden técnico para alcanzar paridad CorelDRAW 2026. No implementar módulos en paralelo.

## Fase 1 — Fundación workspace (flujo profesional básico)

**Por qué primero:** sin property bar contextual ni preferencias, el editor "funciona" pero no se siente profesional.

1. **G-01 Property bar contextual** — por tipo de objeto (selección/rect/elipse/curva/texto/grupo/multi). *Alta prioridad, complejidad media. Dep: componente contextual + selState.*
2. **G-17 Menú Comprar** — eliminar o convertir en "Acerca de/licencias" informativo. *Trivial.*
3. **G-10 Tabla + items muertos** — implementar inserción básica (`setTableSpec` ya existe) u ocultar menú. *Media.*
4. **G-05 Preferencias** — diálogo Opciones real (tema, unidades por defecto, snap, atajos futuros). *Media. Dep: prefs store.*

## Fase 2 — Edición vectorial pendiente

5. **G-11 Recortar/Borrador** — verificar/completar geometría (crop/eraser reales vía boolean). *Media.*
6. **G-18 vsd + G-19 splitPath** — ops de segmento/nodo. *Media.*
7. **G-07 Tipografía de párrafo** — interlineado, tabs, sangrías. *Media. Dep: text model.*
8. **G-08 Páginas enfrentadas/maestras** — completar comportamiento. *Alta.*

## Fase 3 — Efectos y producción

9. **G-04/G-09 Autotrace** — auditar opciones y calidad; completar niveles. *Alta.*
10. **G-03 PDF editorial** — `exportPDF` real (pdf-lib o motor propio). *Media.*
11. **G-02 Efectos no destructivos** — stack de efectos vivos (`obj.meta.fx`). *Alta — rediseño modelo.*
12. **G-15 Separaciones + marcas imprenta** — flujo CMYK completo. *Alta.*

## Fase 4 — Profundidad y personalización

13. **G-06 Dockers acoplables** — sistema docking. *Alta.*
14. **G-12/G-13 Workspaces + atajos** — layouts + remap. *Media. Dep: G-05.*
15. **G-14 Menú contextual** — cobertura clic derecho. *Media.*
16. **G-16 Plantillas** — catálogo real. *Media.*
17. **G-20/G-21/G-22/G-23** — smartFill, enhance, EPS, armonías, automatización. *Resto.*

## Innovaciones TRAXELIA (post-paridad)

Solo tras Fase 1–4: AI con API key propia del usuario, funciones exclusivas CreativeCR.

## Reglas

- No tocar NovaEngine salvo para gaps del modelo documental (con spec+migración documentadas).
- Cada módulo: alcance + comportamiento esperado + deps + UX + tests + criterios aceptación.
- Distinguir siempre: paridad funcional ≠ mejora UX ≠ innovación propia.
