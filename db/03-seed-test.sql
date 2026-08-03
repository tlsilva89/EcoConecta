-- =================================================================================
-- ECOCONECTA - MASSA DE TESTE (CENARIO SIMULADO)
--
-- Popula a base com usuarios ficticios e um historico de coletas plausivel para
-- que os paineis (mural do coletor, dashboard do admin, historico do residente)
-- tenham conteudo real desde o primeiro login.
--
-- NAO USAR EM PRODUCAO. Todos os e-mails terminam em @exemplo.com justamente
-- para permitir a limpeza em um comando (ver rodape do arquivo).
--
-- SENHA DE TODOS OS USUARIOS: Senha@123
-- Hashes gerados com Argon2id nos mesmos parametros de Argon2PasswordHasher
-- (t=3, m=64MB, p=4, len=32) e conferidos com Isopoh.Cryptography.Argon2.
--
-- As respostas secretas ja estao no formato normalizado por
-- NormalizeSecretAnswer (minusculas, sem acento), entao o fluxo de recuperacao
-- de senha (RN-03) tambem funciona. Respostas em texto plano:
--
--   marina.albuquerque@exemplo.com   -> Taubate
--   sebastiao.ramos@exemplo.com      -> Boneco
--   cleide.nogueira@exemplo.com      -> Escola Estadual Olga Chakur
--   adilson.prates@exemplo.com       -> Feijoada
--   renata.vasques@exemplo.com       -> Camila
--   joaquim.ferreira@exemplo.com     -> Aparecida
--   beatriz.camargo@exemplo.com      -> Nina
--   otavio.bandeira@exemplo.com      -> Lasanha
--   larissa.fontes@exemplo.com       -> Juliana
--   wellington.prado@exemplo.com     -> Colegio Sao Judas
--   sueli.matarazzo@exemplo.com      -> Guaratingueta
--   diego.alencastro@exemplo.com     -> Thor
--   fernanda.quirino@exemplo.com     -> Moqueca
--   heitor.vasconcelos@exemplo.com   -> Rodrigo
--
-- Os CPFs sao sequencias de digitos repetidos: reprovam no calculo do digito
-- verificador de proposito, para nunca colidirem com o documento de uma pessoa real.
--
-- O script e idempotente: rodar de novo nao duplica nada.
-- =================================================================================

SET client_encoding = 'UTF8';

-- ---------------------------------------------------------------------------------
-- 1. ADMIN VOLUNTARIO
-- Inserido primeiro porque os coletores verificados apontam para ele em VerifiedBy.
-- ---------------------------------------------------------------------------------
INSERT INTO Users (
    Name, Email, PasswordHash, Phone, Role,
    AddressStreet, AddressNumber, AddressComplement, AddressNeighborhood,
    AddressZipCode, AddressCity, AddressState,
    SecretQuestion, SecretAnswerHash,
    Bio, IsActive, LastLoginAt, CreatedAt
) VALUES (
    'Marina Albuquerque', 'marina.albuquerque@exemplo.com',
    '$argon2id$v=19$m=65536,t=3,p=4$WmJuejJlS0lsYmFVSXpZUQ$k7JE3VjxEQzCd4njZfg0i200oqpGoky31ORTEUxMEBM',
    '(12) 98800-9900', 'AdminVoluntario',
    'Praça Afonso Pena', '30', NULL, 'Centro',
    '12210-000', 'São José dos Campos', 'SP',
    'Qual a cidade em que sua mae nasceu?',
    '$argon2id$v=19$m=65536,t=3,p=4$Q2UzcVJBOU1lNDJRMHVPbg$flvXK+t2JhhUBAF0nu5QlIFVwCArASSFThC2BBwmKGE',
    'Voluntária responsável por verificar coletores e acompanhar os indicadores da plataforma.',
    TRUE, NOW() - INTERVAL '4 hours', NOW() - INTERVAL '120 days'
)
ON CONFLICT (Email) DO NOTHING;

-- ---------------------------------------------------------------------------------
-- 2. COLETORES
-- Mistura proposital de perfis para exercitar as regras de confianca da pesquisa:
--   3 verificados e ativos, 1 recem-chegado sem selo, 1 com a conta desativada.
-- A foto e obrigatoria no cadastro do coletor, entao geramos um avatar SVG inline
-- (data URI) a partir das iniciais - sem dependencia de rede.
-- ---------------------------------------------------------------------------------
INSERT INTO Users (
    Name, Email, PasswordHash, Phone, Role,
    AddressStreet, AddressNumber, AddressComplement, AddressNeighborhood,
    AddressZipCode, AddressCity, AddressState,
    SecretQuestion, SecretAnswerHash,
    PhotoUrl, DocumentNumber, VehicleType, VehiclePlate, CooperativeName, Bio,
    IsVerified, VerifiedAt, VerifiedBy, IsActive, LastLoginAt, CreatedAt
)
SELECT
    t.name, t.email, t.pwd, t.phone, 'Coletor',
    t.street, t.number, NULL, t.neighborhood,
    t.zip, 'São José dos Campos', 'SP',
    t.question, t.answer,
    'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 96 96%22%3E'
        || '%3Crect width=%2296%22 height=%2296%22 rx=%2248%22 fill=%22%23' || t.color || '%22/%3E'
        || '%3Ctext x=%2248%22 y=%2263%22 font-family=%22sans-serif%22 font-size=%2238%22 '
        || 'font-weight=%22600%22 fill=%22%23ffffff%22 text-anchor=%22middle%22%3E' || t.initials
        || '%3C/text%3E%3C/svg%3E',
    t.document, t.vehicle, t.plate, t.cooperative, t.bio,
    t.verified,
    CASE WHEN t.verified THEN NOW() - MAKE_INTERVAL(days => t.created_days - 3) END,
    CASE WHEN t.verified THEN (SELECT Id FROM Users WHERE Role = 'AdminVoluntario' ORDER BY Id LIMIT 1) END,
    t.active,
    CASE WHEN t.active THEN NOW() - MAKE_INTERVAL(hours => t.last_login_h) END,
    NOW() - MAKE_INTERVAL(days => t.created_days)
FROM (VALUES
    ('Sebastião Ramos', 'sebastiao.ramos@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$dWRsZjVPTW05bHNaWTU1bw$PkTaOV3TSCuKhUzeAkTqMUW4Q3Q9hziNdnoobm82zAw',
     '(12) 99700-1042', 'Rua Paraibuna', '128', 'Vila Ema', '12243-000',
     'Qual o nome do seu primeiro animal de estimacao?',
     '$argon2id$v=19$m=65536,t=3,p=4$RTcxSkxtWU45OW9PZUdYMw$rx30gSJnhJwOHRR/L+1+Dj/9FSXzTMoBAGmacewcHUY',
     '0D9488', 'SR', '111.111.111-11', 'Carroca', 'CRR-0142', 'Cooperativa Recicla Vale',
     'Trabalho com reciclagem no Vale do Paraíba há 18 anos. Atendo Vila Ema e bairros vizinhos de carroça.',
     TRUE, TRUE, 110, 3),

    ('Cleide Nogueira', 'cleide.nogueira@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$a1JQZXE2OUcyZHg5SVpBdA$RzT8lMf7RQTvQYPQytGirSMoTm7QEMwyLLzjjLW3JgM',
     '(12) 99700-2318', 'Avenida Andrômeda', '940', 'Jardim Satélite', '12230-000',
     'Qual o nome da sua primeira escola?',
     '$argon2id$v=19$m=65536,t=3,p=4$VGM1b2Q2UnJlQXhpM0dJdw$lWKXSK1HnDvMTQSdXfdOIJl7MXw5pr3kNfXGOzZ5sys',
     '7C3AED', 'CN', '222.222.222-22', 'Moto', 'FKR2A34', 'Coopervida',
     'Coletora desde 2019, especializada em eletrônicos e pilhas. Quando dá, retiro no mesmo dia.',
     TRUE, TRUE, 95, 6),

    ('Adilson Prates', 'adilson.prates@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$bkRhSlVUZmxFT0VwVGl4bA$uME3jeTUGXrkjufkAa+ImYlv0a6Pr/nsQZXuytEYcn8',
     '(12) 99700-5577', 'Rua Bento Gonçalves', '315', 'Jardim das Indústrias', '12240-000',
     'Qual o seu prato de comida favorito?',
     '$argon2id$v=19$m=65536,t=3,p=4$dk1jUG15S2x6bk5CQ3gzVw$MpV8R76j0+qcU884cjOdEmNA54oHAcDANFUFXZRiimY',
     'B45309', 'AP', '333.333.333-33', 'Caminhonete', 'GDT7B12', 'Cooperativa Recicla Vale',
     'Caminhonete própria para volumes grandes: móveis, metal e vidro. Aviso sempre antes de chegar.',
     TRUE, TRUE, 82, 11),

    -- Sem selo: aparece na fila de verificacao do AdminVoluntario.
    ('Renata Vasques', 'renata.vasques@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$OG9SbFZpMHV0aVVFb212cQ$1AC1mPL+XD/0zmTaHUU9nNetESCjBHe7/WJIroOqYIg',
     '(12) 99700-8890', 'Rua das Palmeiras', '77', 'Urbanova', '12244-000',
     'Qual o nome do seu melhor amigo de infancia?',
     '$argon2id$v=19$m=65536,t=3,p=4$NVNmUFNFY1RKb3dIb3RzZA$LRLY2R4BJp4RnBKvXoSMJmr5Rz3RE7zRP4vnEm3YNC8',
     'DB2777', 'RV', '444.444.444-44', 'Bicicleta', NULL, 'Coleta Solidária Urbanova',
     'Faço coletas pequenas de bicicleta na região do Urbanova. Estou começando agora na plataforma.',
     FALSE, TRUE, 21, 2),

    -- Conta desativada: o login deve responder 403 "Esta conta esta desativada".
    ('Joaquim Ferreira', 'joaquim.ferreira@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$d0R5VTFlT1pET0VJRmFBWA$vnBigh2j3fWgMgpt/xUqU2jdX/y+AjFwNYDHHLKRDh8',
     '(12) 99700-3366', 'Rua Onze', '22', 'Campo dos Alemães', '12239-000',
     'Qual a cidade em que sua mae nasceu?',
     '$argon2id$v=19$m=65536,t=3,p=4$OVNvZ2EzQU5tb2h5dG1sUg$YQC66rtRKY2Lw70TNxKePMTKofJ9vsmxKQpUEVJs+x4',
     '64748B', 'JF', '555.555.555-55', 'APe', NULL, NULL,
     'Recolho papelão a pé pelo Campo dos Alemães.',
     FALSE, FALSE, 0, 47)
) AS t(name, email, pwd, phone, street, number, neighborhood, zip,
       question, answer, color, initials, document, vehicle, plate, cooperative, bio,
       verified, active, last_login_h, created_days)
ON CONFLICT (Email) DO NOTHING;

-- ---------------------------------------------------------------------------------
-- 3. RESIDENTES
-- Espalhados por bairros diferentes de Sao Jose dos Campos para o relatorio de
-- regioes do admin (GetTopBairrosAsync) nao ficar concentrado em um ponto so.
-- ---------------------------------------------------------------------------------
INSERT INTO Users (
    Name, Email, PasswordHash, Phone, Role,
    AddressStreet, AddressNumber, AddressComplement, AddressNeighborhood,
    AddressZipCode, AddressCity, AddressState,
    SecretQuestion, SecretAnswerHash,
    IsActive, LastLoginAt, CreatedAt
)
SELECT
    t.name, t.email, t.pwd, t.phone, 'Residente',
    t.street, t.number, t.complement, t.neighborhood,
    t.zip, 'São José dos Campos', 'SP',
    t.question, t.answer,
    TRUE,
    NOW() - MAKE_INTERVAL(hours => t.last_login_h),
    NOW() - MAKE_INTERVAL(days => t.created_days)
FROM (VALUES
    ('Beatriz Camargo', 'beatriz.camargo@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$aEtvOUZPWVpBZE1vam5kUg$nqtiEt+RPVFKG+fAQ1Xxtbeg+U6c5txpeWIg7fh2IC8',
     '(12) 98800-1101', 'Avenida Salmão', '512', 'Apto 74', 'Jardim Aquarius', '12246-030',
     'Qual o nome do seu primeiro animal de estimacao?',
     '$argon2id$v=19$m=65536,t=3,p=4$OVV6V2ZOcUtwVTd6ZWs1VQ$WcaCKscs6iB5LyhqkeP2YP6BCF6/swrfBXfuSrpcb3g',
     9, 104),

    ('Otávio Bandeira', 'otavio.bandeira@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$ZkxIdlF4MG9wdE9aRzZDWQ$sbG2uw2ZRMr+2qUNM0fsq1DDzoEnvr+jQOf/MbcFv8Q',
     '(12) 98800-2202', 'Rua Coronel José Monteiro', '210', NULL, 'Vila Adyana', '12245-020',
     'Qual o seu prato de comida favorito?',
     '$argon2id$v=19$m=65536,t=3,p=4$QUVKNWxndFNtdE5mM09vWQ$iHGKDq2VrJq1HAN6wXqs4P8LtTTuuV+UEFAfgV2cFbw',
     30, 92),

    ('Larissa Fontes', 'larissa.fontes@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$WlNBVkpIcWppVUthSUhCRw$qA6bepNQk1YnRZSgfVVx1Q/OLJXk/Yp/SHcaHouXNWo',
     '(12) 98800-3303', 'Rua dos Manacás', '88', 'Casa 2', 'Bosque dos Eucaliptos', '12233-050',
     'Qual o nome do seu melhor amigo de infancia?',
     '$argon2id$v=19$m=65536,t=3,p=4$ZDR0YTNmSkNDNkM3YjhDMg$QqzOvLXdO5k/f5Vrjgnzpt+SjIO9/zwv+d+dXYcIvq0',
     5, 80),

    ('Wellington Prado', 'wellington.prado@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$endQcWVmQkJ2RkQ3ME1ZbQ$3brE68cpeR5c1NyllbBVypwWY+m++3As8rsM1ggorGI',
     '(12) 98800-4404', 'Rua Trinta e Um de Março', '405', NULL,
     'Conjunto Residencial Trinta e Um de Março', '12237-100',
     'Qual o nome da sua primeira escola?',
     '$argon2id$v=19$m=65536,t=3,p=4$ZWNXT2RieG1Fbk9wY0lkQg$NUVD39M6NCYWj6RN1oj5BKgTAgwdxZgZBCMvgQQ1LzM',
     14, 71),

    ('Sueli Matarazzo', 'sueli.matarazzo@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$cHM3ZkxKWlZpSEl2TGJDdg$YXT3BG7XogHGM2bTBEjd4ZAHdCzdTwhVB+SJIKOE0jA',
     '(12) 98800-5505', 'Avenida Andrômeda', '1450', 'Bloco B, Apto 32', 'Jardim Satélite', '12230-001',
     'Qual a cidade em que sua mae nasceu?',
     '$argon2id$v=19$m=65536,t=3,p=4$dHo2cllnanhMZWROMDF1Ng$B92/QUgcGNHzx8GInfZPmDdnj5M6wzyhDHp6a1YbNPs',
     26, 68),

    ('Diego Alencastro', 'diego.alencastro@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$QWQ4cnRsMkd6TnJsVHF3cA$5/c6oE6ZaHn86Np8KQS5Kb6XDrTswn25rETUhbHVY/w',
     '(12) 98800-6606', 'Rua Sete de Setembro', '63', NULL, 'Centro', '12210-030',
     'Qual o nome do seu primeiro animal de estimacao?',
     '$argon2id$v=19$m=65536,t=3,p=4$bHdZeFc4djVBWTVvRHNIMA$nlI7lfDzeiYxcBzvi/UnUNWTJcTjPvgRJVxbjFQfAj4',
     3, 63),

    ('Fernanda Quirino', 'fernanda.quirino@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$U0FJU2VjZ3VnRGNBU1lpeQ$schrvdIbQKbZN27+G4+EjaGzD7DVt1SOBkkzCj9HZzo',
     '(12) 98800-7707', 'Rua Guaratinguetá', '940', NULL, 'Parque Industrial', '12235-700',
     'Qual o seu prato de comida favorito?',
     '$argon2id$v=19$m=65536,t=3,p=4$WjZVV2Z5MFNqNUptVko0dg$fKu6+5DLhVO5DNby11C5/oPf6a+bt2AqRU/+djg+cg0',
     48, 52),

    ('Heitor Vasconcelos', 'heitor.vasconcelos@exemplo.com',
     '$argon2id$v=19$m=65536,t=3,p=4$ZDRyU0JQZHAxd010TmZ2SA$2ugRG/vuGihF1X3n6nVa0UYP/tAeU6WHAk2b1kGqLlg',
     '(12) 98800-8808', 'Alameda dos Ipês', '15', NULL, 'Urbanova', '12244-090',
     'Qual o nome do seu melhor amigo de infancia?',
     '$argon2id$v=19$m=65536,t=3,p=4$ZUFVRGNEYWE2UUExaU9EUQ$N9NUVWmP83StH5hSlMfLQ2rGo/h+v2BwKlBBoDR3Uik',
     19, 34)
) AS t(name, email, pwd, phone, street, number, complement, neighborhood, zip,
       question, answer, last_login_h, created_days)
ON CONFLICT (Email) DO NOTHING;

-- ---------------------------------------------------------------------------------
-- 4. COLETAS, MATERIAIS, HISTORICO, AVALIACOES E NOTIFICACOES
--
-- A carga e dirigida por uma unica tabela de dados: o bloco abaixo percorre cada
-- linha e reproduz exatamente os efeitos colaterais que ColetaService/ColetaRepository
-- produziriam no fluxo real (trilha de auditoria, notificacao e avaliacao). Assim a
-- massa de teste nao "mente" sobre o estado do sistema.
--
-- Todas as datas sao relativas a NOW(), entao o cenario continua coerente
-- independentemente de quando o script rodar.
-- ---------------------------------------------------------------------------------
DO $$
DECLARE
    r            RECORD;
    v_res        Users%ROWTYPE;
    v_col_id     INT;
    v_col_name   VARCHAR(150);
    v_coleta     INT;
    v_code       VARCHAR(12);
    v_created    TIMESTAMPTZ;
    v_scheduled  DATE;
    v_accepted   TIMESTAMPTZ;
    v_completed  TIMESTAMPTZ;
    v_cancelled  TIMESTAMPTZ;
    v_rated_at   TIMESTAMPTZ;
    v_total      INT := 0;
BEGIN
    IF EXISTS (
        SELECT 1 FROM Coletas c
        JOIN Users u ON u.Id = c.ResidenteId
        WHERE u.Email LIKE '%@exemplo.com'
    ) THEN
        RAISE NOTICE 'Massa de teste ja aplicada - nenhuma coleta foi criada.';
        RETURN;
    END IF;

    FOR r IN
        SELECT * FROM (VALUES
            -- ----- CONCLUIDAS: alimentam o grafico mensal, o total de kg e as avaliacoes -----
            ('beatriz.camargo@exemplo.com',    'sebastiao.ramos@exemplo.com', 'Concluida', 'Medio',
             'papelao,plastico',
             'Caixas da mudança e garrafas PET. Deixo tudo na garagem, pode tocar o interfone do 74.',
             96, -94, 'Manha', 18.40, NULL::VARCHAR, 6::INT, 5::INT,
             'Muito educado e pontual. Levou tudo direitinho.'::VARCHAR),

            ('diego.alencastro@exemplo.com',   'cleide.nogueira@exemplo.com', 'Concluida', 'Pequeno',
             'eletronicos,pilhas',
             'Dois celulares antigos, um carregador queimado e uma caixa de pilhas guardada há anos.',
             88, -86, 'Tarde', 4.20, NULL, 3, 5,
             'Chegou no horário combinado e ainda explicou o descarte correto das pilhas.'),

            ('larissa.fontes@exemplo.com',     'sebastiao.ramos@exemplo.com', 'Concluida', 'Grande',
             'papelao,vidro,metal',
             'Reforma da cozinha: muita caixa, vidros de conserva e umas panelas velhas.',
             74, -71, 'Manha', 31.10, NULL, 19, 4,
             'Coleta ok, só atrasou uns vinte minutos.'),

            ('sueli.matarazzo@exemplo.com',    'adilson.prates@exemplo.com',  'Concluida', 'Medio',
             'oleo,plastico',
             'Três garrafas PET cheias de óleo usado e as embalagens do mês.',
             66, -64, 'Tarde', 12.75, NULL, 8, 4,
             'Atendimento bom, veio de caminhonete e levou tudo de uma vez.'),

            ('otavio.bandeira@exemplo.com',    'cleide.nogueira@exemplo.com', 'Concluida', 'Pequeno',
             'eletronicos',
             'Notebook antigo que não liga mais e dois roteadores.',
             58, -56, 'Noite', 6.90, NULL, 2, 5,
             'Perfeito, recomendo. Já agendei a próxima.'),

            ('wellington.prado@exemplo.com',   'sebastiao.ramos@exemplo.com', 'Concluida', 'Medio',
             'papelao,plastico,metal',
             'Separo tudo em sacos diferentes toda semana. Portão azul.',
             45, -43, 'Manha', 22.30, NULL, 11, 5,
             'Sempre o mesmo cuidado. Excelente profissional.'),

            ('fernanda.quirino@exemplo.com',   'adilson.prates@exemplo.com',  'Concluida', 'Grande',
             'metal,vidro',
             'Sobra de obra: ferragens, um portãozinho e vidros de janela embalados.',
             38, -35, 'Tarde', 40.60, NULL, 27, 3,
             'Levou o material, mas deixou um pouco de sujeira na calçada.'),

            ('heitor.vasconcelos@exemplo.com', 'cleide.nogueira@exemplo.com', 'Concluida', 'Pequeno',
             'roupas',
             'Duas sacolas de roupa em bom estado para doação.',
             30, -28, 'Tarde', 5.50, NULL, 5, 4,
             'Rápida e simpática. Confirmou que as roupas foram para doação.'),

            ('beatriz.camargo@exemplo.com',    'sebastiao.ramos@exemplo.com', 'Concluida', 'Pequeno',
             'organicos,papelao',
             'Borra de café e cascas para compostagem, mais as caixas da semana.',
             22, -20, 'Manha', 9.80, NULL, 4, 5,
             'Ótimo como sempre.'),

            -- Concluidas ainda sem avaliacao: o residente ve o convite para avaliar.
            ('diego.alencastro@exemplo.com',   'renata.vasques@exemplo.com',  'Concluida', 'Pequeno',
             'plastico',
             'Poucas embalagens, dá pra levar de bicicleta tranquilo.',
             15, -13, 'Tarde', 3.40, NULL, 31, NULL, NULL),

            ('sueli.matarazzo@exemplo.com',    'adilson.prates@exemplo.com',  'Concluida', 'Medio',
             'papelao',
             'Caixas do enxoval do neto, já desmontadas.',
             9, -7, 'Manha', 14.00, NULL, 9, NULL, NULL),

            ('larissa.fontes@exemplo.com',     'cleide.nogueira@exemplo.com', 'Concluida', 'Pequeno',
             'oleo',
             'Uma garrafa de óleo de fritura, bem fechada.',
             4, -1, 'Noite', 2.60, NULL, 7, NULL, NULL),

            -- ----- EM ANDAMENTO: coletor ja aceitou e a retirada esta agendada -----
            ('otavio.bandeira@exemplo.com',    'sebastiao.ramos@exemplo.com', 'EmAndamento', 'Medio',
             'papelao,plastico',
             'Acumulei duas semanas de recicláveis. Posso deixar na portaria.',
             3, 1, 'Manha', NULL, NULL, 14, NULL, NULL),

            ('heitor.vasconcelos@exemplo.com', 'cleide.nogueira@exemplo.com', 'EmAndamento', 'Grande',
             'vidro,metal,papelao',
             'Confraternização do condomínio: muita garrafa e latinha. Vidro já está embalado.',
             2, 2, 'Tarde', NULL, NULL, 5, NULL, NULL),

            ('wellington.prado@exemplo.com',   'adilson.prates@exemplo.com',  'EmAndamento', 'Pequeno',
             'eletronicos,pilhas',
             'Uma TV de tubo antiga e um pote de pilhas. A TV é pesada, precisa de dois.',
             2, 3, 'Manha', NULL, NULL, 21, NULL, NULL),

            ('fernanda.quirino@exemplo.com',   'renata.vasques@exemplo.com',  'EmAndamento', 'Pequeno',
             'roupas,plastico',
             'Sacola de roupas e algumas embalagens. Estou em casa depois das 14h.',
             1, 1, 'Tarde', NULL, NULL, 3, NULL, NULL),

            -- ----- PENDENTES: e o que aparece no mural do coletor -----
            ('beatriz.camargo@exemplo.com',    NULL, 'Pendente', 'Grande',
             'papelao,plastico,vidro',
             'Faxina geral do apartamento. Bastante coisa, melhor vir com carrinho.',
             2, 2, 'Manha', NULL, NULL, NULL, NULL, NULL),

            ('diego.alencastro@exemplo.com',   NULL, 'Pendente', 'Pequeno',
             'eletronicos',
             'Uma impressora que parou de funcionar e três cabos HDMI.',
             1, 3, 'Tarde', NULL, NULL, NULL, NULL, NULL),

            ('sueli.matarazzo@exemplo.com',    NULL, 'Pendente', 'Medio',
             'oleo,organicos',
             'Óleo usado do mês e restos de poda do quintal.',
             1, 4, 'Manha', NULL, NULL, NULL, NULL, NULL),

            ('wellington.prado@exemplo.com',   NULL, 'Pendente', 'Medio',
             'metal,papelao',
             'Latinhas da churrascaria da esquina que eu junto e caixas de papelão.',
             0, 2, 'Tarde', NULL, NULL, NULL, NULL, NULL),

            ('larissa.fontes@exemplo.com',     NULL, 'Pendente', 'Pequeno',
             'pilhas,eletronicos',
             'Pote de pilhas do controle e um fone quebrado. Sei que não pode ir no lixo comum.',
             0, 5, 'Noite', NULL, NULL, NULL, NULL, NULL),

            ('heitor.vasconcelos@exemplo.com', NULL, 'Pendente', 'Grande',
             'outros,plastico',
             'Uma piscina de plástico furada e brinquedos velhos das crianças.',
             0, 6, 'Manha', NULL, NULL, NULL, NULL, NULL),

            -- ----- CANCELADAS: RN-05, so podem ser canceladas enquanto ninguem aceita -----
            ('fernanda.quirino@exemplo.com',   NULL, 'Cancelada', 'Pequeno',
             'plastico',
             'Poucas embalagens plásticas.',
             20, -18, 'Tarde', NULL, 'Consegui levar no ecoponto antes da data.', NULL, NULL, NULL),

            ('otavio.bandeira@exemplo.com',    NULL, 'Cancelada', 'Medio',
             'roupas,papelao',
             'Roupas para doação e caixas.',
             12, -10, 'Manha', NULL, 'Viagem de última hora, vou reagendar quando voltar.', NULL, NULL, NULL)
        ) AS t(res_email, col_email, status, volume, materials, obs,
               created_days, sched_offset, period, weight, cancel_reason,
               accept_h, score, comment)
    LOOP
        SELECT * INTO v_res FROM Users WHERE Email = r.res_email;
        SELECT Id, Name INTO v_col_id, v_col_name FROM Users WHERE Email = r.col_email;

        -- Horas deslocadas por linha para os registros nao nascerem todos no mesmo minuto
        v_created   := NOW() - MAKE_INTERVAL(days => r.created_days, hours => r.created_days % 7);
        v_scheduled := CURRENT_DATE + r.sched_offset;
        v_accepted  := CASE WHEN r.accept_h IS NOT NULL
                            THEN v_created + MAKE_INTERVAL(hours => r.accept_h) END;
        -- A retirada acontece dentro do turno agendado
        v_completed := CASE WHEN r.status = 'Concluida'
                            THEN v_scheduled + CASE r.period
                                                   WHEN 'Manha' THEN TIME '10:20'
                                                   WHEN 'Tarde' THEN TIME '15:40'
                                                   ELSE TIME '19:15'
                                               END END;
        v_cancelled := CASE WHEN r.status = 'Cancelada'
                            THEN v_created + INTERVAL '20 hours' END;

        INSERT INTO Coletas (
            ResidenteId, ColetorId, VolumeCategory, Observations,
            ScheduledDate, ScheduledPeriod, Status, CancelReason,
            PickupStreet, PickupNumber, PickupComplement, PickupNeighborhood,
            PickupZipCode, PickupCity, CollectedWeightKg,
            CreatedAt, UpdatedAt, AcceptedAt, CompletedAt, CancelledAt
        ) VALUES (
            v_res.id, v_col_id, r.volume, r.obs,
            v_scheduled, r.period, r.status, r.cancel_reason,
            v_res.addressstreet, v_res.addressnumber, v_res.addresscomplement,
            v_res.addressneighborhood, v_res.addresszipcode, v_res.addresscity,
            r.weight,
            v_created,
            COALESCE(v_completed, v_cancelled, v_accepted, v_created),
            v_accepted, v_completed, v_cancelled
        )
        RETURNING Id, PublicCode INTO v_coleta, v_code;

        v_total := v_total + 1;

        INSERT INTO ColetaMaterials (ColetaId, MaterialId)
        SELECT v_coleta, m.Id
        FROM Materials m
        WHERE m.Slug = ANY(string_to_array(r.materials, ','));

        -- ---- Trilha de auditoria (mesmas notas gravadas pelo ColetaRepository) ----
        INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note, CreatedAt)
        VALUES (v_coleta, NULL, 'Pendente', v_res.id, 'Solicitacao criada pelo residente', v_created);

        IF v_accepted IS NOT NULL THEN
            INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note, CreatedAt)
            VALUES (v_coleta, 'Pendente', 'EmAndamento', v_col_id, 'Coleta aceita pelo coletor', v_accepted);
        END IF;

        IF v_completed IS NOT NULL THEN
            INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note, CreatedAt)
            VALUES (v_coleta, 'EmAndamento', 'Concluida', v_col_id, 'Material recolhido', v_completed);
        END IF;

        IF v_cancelled IS NOT NULL THEN
            INSERT INTO ColetaStatusHistory (ColetaId, FromStatus, ToStatus, ChangedByUserId, Note, CreatedAt)
            VALUES (v_coleta, 'Pendente', 'Cancelada', v_res.id,
                    COALESCE(r.cancel_reason, 'Cancelada pelo residente'), v_cancelled);
        END IF;

        -- ---- Notificacoes (espelham NotifyColetoresDaRegiaoAsync e o ColetaService) ----
        IF r.status = 'Pendente' THEN
            INSERT INTO Notifications (UserId, Title, Message, Type, Link, ColetaId, IsRead, CreatedAt)
            SELECT u.Id, 'Nova coleta disponivel',
                   v_res.addressneighborhood || ' - volume ' || LOWER(r.volume) || '. Confira no mural.',
                   'info', '/mural', v_coleta,
                   v_created < NOW() - INTERVAL '7 days',
                   v_created
            FROM Users u
            WHERE u.Role = 'Coletor' AND u.IsActive = TRUE AND u.AddressCity ILIKE v_res.addresscity;
        END IF;

        IF v_accepted IS NOT NULL THEN
            INSERT INTO Notifications (UserId, Title, Message, Type, Link, ColetaId, IsRead, CreatedAt)
            VALUES (v_res.id, 'Coletor a caminho!',
                    v_col_name || ' aceitou sua coleta ' || v_code || ' e vai buscar o material.',
                    'success', '/coletas/' || v_coleta, v_coleta,
                    v_accepted < NOW() - INTERVAL '7 days', v_accepted);
        END IF;

        IF v_completed IS NOT NULL THEN
            INSERT INTO Notifications (UserId, Title, Message, Type, Link, ColetaId, IsRead, CreatedAt)
            VALUES (v_res.id, 'Coleta concluida',
                    'A coleta ' || v_code || ' foi finalizada. Que tal avaliar o coletor?',
                    'success', '/coletas/' || v_coleta, v_coleta,
                    r.score IS NOT NULL, v_completed);
        END IF;

        -- ---- Avaliacao: o trigger trg_ratings_refresh recalcula a media do coletor ----
        IF r.score IS NOT NULL THEN
            v_rated_at := v_completed + INTERVAL '5 hours';

            INSERT INTO Ratings (ColetaId, RatedUserId, RatedByUserId, Score, Comment, CreatedAt)
            VALUES (v_coleta, v_col_id, v_res.id, r.score, r.comment, v_rated_at);

            INSERT INTO Notifications (UserId, Title, Message, Type, Link, ColetaId, IsRead, CreatedAt)
            VALUES (v_col_id, 'Voce recebeu uma avaliacao',
                    'A coleta ' || v_code || ' recebeu ' || r.score || ' de 5 estrelas.',
                    CASE WHEN r.score >= 4 THEN 'success' ELSE 'info' END,
                    '/coletas/' || v_coleta, v_coleta,
                    v_rated_at < NOW() - INTERVAL '7 days', v_rated_at);
        END IF;
    END LOOP;

    RAISE NOTICE 'Massa de teste aplicada: % coletas criadas.', v_total;
END $$;

-- =================================================================================
-- LIMPEZA
--
-- Apagar as coletas ANTES dos usuarios. Users -> Coletas.ColetorId e ON DELETE SET
-- NULL, entao remover um coletor primeiro tentaria zerar o ColetorId de coletas ja
-- concluidas e esbarraria em chk_coleta_concluida. Removidas as coletas, o DELETE
-- em Users leva junto materiais da coleta, historico, avaliacoes e notificacoes.
--
--   BEGIN;
--   DELETE FROM Coletas
--    WHERE ResidenteId IN (SELECT Id FROM Users WHERE Email LIKE '%@exemplo.com')
--       OR ColetorId  IN (SELECT Id FROM Users WHERE Email LIKE '%@exemplo.com');
--   DELETE FROM Users WHERE Email LIKE '%@exemplo.com';
--   COMMIT;
--
-- Para reaplicar depois, rode este arquivo de novo:
--
--   docker exec -i ecoconecta-db psql -U ecoconecta -d ecoconecta_db < db/03-seed-test.sql
-- =================================================================================
