-- Existencia mínima por producto (025, C-31)

SELECT pg_temp.producto_prueba('PRB-MIN', 3);

SELECT pg_temp.debe_cumplirse('Un producto nuevo tiene existencia mínima 2 por defecto',
    (SELECT existencia_minima FROM catalogo.producto WHERE sku = 'PRB-MIN') = 2);

SELECT pg_temp.debe_fallar('Una existencia mínima negativa se rechaza',
    $$UPDATE catalogo.producto SET existencia_minima = -1 WHERE sku = 'PRB-MIN'$$, '23514');

SELECT pg_temp.debe_cumplirse('Con 3 unidades y el mínimo de 2, no está bajo el mínimo',
    NOT (SELECT bajo_minimo FROM reportes.v_existencias WHERE sku = 'PRB-MIN'));

UPDATE catalogo.producto SET existencia_minima = 5 WHERE sku = 'PRB-MIN';

SELECT pg_temp.debe_cumplirse('Con mínimo 5 y 3 unidades, está bajo el mínimo',
    (SELECT bajo_minimo AND existencia_minima = 5 FROM reportes.v_existencias WHERE sku = 'PRB-MIN'));

UPDATE catalogo.producto SET existencia_minima = 3 WHERE sku = 'PRB-MIN';

SELECT pg_temp.debe_cumplirse('Con el stock igual al mínimo, está bajo el mínimo',
    (SELECT bajo_minimo FROM reportes.v_existencias WHERE sku = 'PRB-MIN'));

UPDATE catalogo.producto SET existencia_minima = 0, stock = 0 WHERE sku = 'PRB-MIN';

SELECT pg_temp.debe_cumplirse('Con mínimo 0 nunca está bajo el mínimo, aunque no haya stock',
    NOT (SELECT bajo_minimo FROM reportes.v_existencias WHERE sku = 'PRB-MIN'));

UPDATE catalogo.producto SET existencia_minima = 5, contrapedido = true WHERE sku = 'PRB-MIN';

SELECT pg_temp.debe_cumplirse('Un producto de contrapedido también entra en la alerta',
    (SELECT bajo_minimo FROM reportes.v_existencias WHERE sku = 'PRB-MIN'));

UPDATE catalogo.producto SET estado = 'descontinuado' WHERE sku = 'PRB-MIN';

SELECT pg_temp.debe_cumplirse('Un producto descontinuado sigue en la vista, pero no está bajo el mínimo',
    (SELECT NOT bajo_minimo FROM reportes.v_existencias WHERE sku = 'PRB-MIN'));

UPDATE catalogo.producto SET estado = 'eliminado' WHERE sku = 'PRB-MIN';

SELECT pg_temp.debe_cumplirse('Un producto eliminado no aparece en la vista (023)',
    NOT EXISTS (SELECT 1 FROM reportes.v_existencias WHERE sku = 'PRB-MIN'));
