-- =====================================================================
-- 025 — existencia mínima por producto
-- Historia/tarea: HU-23 (SCRUM-188), PB-29
-- Justificación: modelo-datos.md § 4, C-31
-- =====================================================================

-- El umbral de la alerta de existencias bajas era fijo en 2 unidades, en la
-- configuración del servidor. Ahora cada producto tiene el suyo. Empieza en
-- 2, así que ninguna alerta de hoy cambia; 0 significa «sin alerta». No se
-- hereda de la familia. El Excel no la trae: se edita en el panel.
ALTER TABLE catalogo.producto
    ADD COLUMN existencia_minima INTEGER NOT NULL DEFAULT 2,
    ADD CONSTRAINT ck_producto_existencia_minima CHECK (existencia_minima >= 0);

-- Misma vista de la 023, con dos columnas más al final (CREATE OR REPLACE
-- solo permite agregar columnas después de las que ya tenía).
-- bajo_minimo: un producto activo (incluidos los de contrapedido) está en
-- la alerta cuando su stock llega a su mínimo o baja de él. La vista ya no
-- muestra los eliminados; los descontinuados sí salen, pero no se van a
-- reponer, así que nunca están bajo el mínimo.
CREATE OR REPLACE VIEW reportes.v_existencias AS
SELECT p.sku,
       p.nombre,
       p.categoria,
       p.stock,
       p.item,
       COALESCE(p.importacion, f.importacion) AS importacion,
       p.item * (1 + COALESCE(p.importacion, f.importacion) / 100) AS costo_total,
       COALESCE(p.margen_ganancia, f.margen_ganancia) AS margen_ganancia,
       p.importacion IS NULL AS importacion_heredada,
       p.margen_ganancia IS NULL AS margen_heredado,
       p.tasa_impuesto,
       p.contrapedido,
       p.existencia_minima,
       p.estado = 'activo'
         AND p.existencia_minima > 0
         AND p.stock <= p.existencia_minima AS bajo_minimo
  FROM catalogo.producto p
  JOIN catalogo.familia f ON f.nombre = p.categoria
 WHERE p.estado <> 'eliminado';
