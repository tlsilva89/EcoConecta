-- =================================================================================
-- ECOCONECTA - CARGA INICIAL
-- Catalogo de materiais baseado nos dados da pesquisa de campo.
-- =================================================================================

INSERT INTO Materials (Slug, Name, Description, Icon, ColorHex, IsHighValue, AvgKgPerUnit, SortOrder) VALUES
    ('eletronicos', 'Lixo Eletronico',  'Celulares, cabos, carregadores, placas e eletrodomesticos pequenos', 'electronics', '#7C3AED', TRUE,  3.50, 1),
    ('papelao',     'Papel e Papelao',  'Caixas, jornais, revistas e papel de escritorio',                     'paper',       '#B45309', FALSE, 2.00, 2),
    ('plastico',    'Plastico',         'Garrafas PET, embalagens, potes e sacolas',                           'plastic',     '#2563EB', FALSE, 1.20, 3),
    ('vidro',       'Vidro',            'Garrafas e potes. Embale bem se estiver quebrado',                    'glass',       '#0D9488', FALSE, 3.00, 4),
    ('metal',       'Metal e Aluminio', 'Latinhas, panelas velhas e ferragens',                                'metal',       '#64748B', FALSE, 1.50, 5),
    ('oleo',        'Oleo de Cozinha',  'Armazene em garrafa PET fechada. Nunca descarte na pia',              'oil',         '#CA8A04', TRUE,  1.00, 6),
    ('pilhas',      'Pilhas e Baterias','Descarte obrigatorio em ponto especial. Nunca no lixo comum',         'battery',     '#DC2626', TRUE,  0.30, 7),
    ('organicos',   'Organicos p/ Compostagem', 'Restos de vegetais, cascas e borra de cafe',                  'organic',     '#16A34A', FALSE, 2.50, 8),
    ('roupas',      'Roupas e Tecidos', 'Pecas em bom estado sao encaminhadas para doacao',                    'textile',     '#DB2777', FALSE, 1.80, 9),
    ('outros',      'Outros Reciclaveis', 'Nao encontrou na lista? Descreva nas observacoes',                  'other',       '#475569', FALSE, 1.00, 10)
ON CONFLICT (Slug) DO NOTHING;
