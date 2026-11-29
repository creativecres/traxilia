# TRAXELIA — Acceptance Criteria

Criterios verificables por módulo. "Funciona" = pasa tests + verificación real, no solo build.

## Global

- [ ] `tsc` 0 errores · `vitest` suite completa verde · `vite build` PASS
- [ ] E2E CDP real para interacciones de puntero (no solo unit tests)
- [ ] Capturas QA reales en ambos temas (no mockups)
- [ ] Sin datos ficticios, sin opciones de menú sin implementación, sin publicidad
- [ ] Compatibilidad `.logopro` preservada en cada cambio del modelo

## Módulos prioritarios

### Property bar contextual (G-01)
- [ ] Seleccionar rect → barra muestra X/Y/W/H/rotación editables, aplican al modelo
- [ ] Seleccionar elipse → muestra ángulos inicio/fin + toggle pie/arco/cuerda
- [ ] Seleccionar texto → fuente/tamaño/peso/interletraje funcionales
- [ ] Seleccionar N objetos → bbox conjunto + alinear/distribuir
- [ ] Sin selección → propiedades de página (tamaño/unidades/orientación)
- [ ] Cambiar valores → 1 undo por cambio, geometría actualizada

### Preferencias (G-05)
- [ ] Menú Herramientas → Opciones abre diálogo funcional
- [ ] Tema, unidades por defecto, snap por defecto persisten entre sesiones
- [ ] Aplicar afecta documentos nuevos

### PDF editorial (G-03)
- [ ] Archivo → Exportar PDF produce archivo válido abrible
- [ ] Objetos vectoriales exportan como vectores (no rasterizados)
- [ ] Texto conserva fuentes embebidas o convertidas a curvas

### Efectos no destructivos (G-02)
- [ ] Aplicar sombra → efecto listado en docker, editable después
- [ ] Reordenar stack de efectos cambia resultado
- [ ] Quitar efecto restaura geometría original

### Párrafo (G-07)
- [ ] Marco de texto con interlineado ajustable
- [ ] Tabs y sangría de párrafo funcionales

### Autotrace (G-04)
- [ ] Bitmap → vectoriza a trayectos editables
- [ ] Opciones monocromo/multicolor producen resultados distintos
- [ ] Resultado abre edición de nodos

### Dockers acoplables (G-06)
- [ ] Docker arrastrable a posición flotante y re-acoplable
- [ ] Layout persiste entre sesiones

## Verificación por fase

| Fase | Debe pasar antes de avanzar |
|---|---|
| Fundación workspace | G-01, G-05, G-10, G-17 + suite completa |
| Edición vectorial | G-11, G-18, G-07, G-08 + tests de nodos |
| Efectos/producción | G-03, G-02, G-04 + integridad documental |
| Profundidad | resto + no regresión |
