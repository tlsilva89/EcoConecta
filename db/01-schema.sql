-- =================================================================================
-- ECOCONECTA - SCRIPT DE INICIALIZACAO DO BANCO DE DADOS
-- PostgreSQL 16+  |  Sem migrations (execucao via Dapper/ADO.NET)
--
-- Evolucao do script original (.claude/scripts/EcoConectaDb.sql) incorporando os
-- requisitos levantados na pesquisa de campo (apresentacao.pptx):
--   * REQUISITO CRITICO DE SEGURANCA (slide 6): "medo de receber estranhos em casa"
--     -> coletor precisa de foto, documento, placa do veiculo/carroca e avaliacao.
--   * 40% guardam lixo eletronico -> catalogo de materiais com valor/instrucoes.
--   * 80% apontam falta de tempo -> janela de agendamento (data + turno).
--   * "O sistema notifica catadores da regiao" -> tabela de notificacoes in-app.
-- =================================================================================

CREATE EXTENSION IF NOT EXISTS citext;

-- ---------------------------------------------------------------------------------
-- Funcao utilitaria: mantem UpdatedAt sempre coerente
-- ---------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.UpdatedAt = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =================================================================================
-- 1. USUARIOS (Residentes, Coletores e Admins Voluntarios)
-- =================================================================================
CREATE TABLE Users (
    Id SERIAL PRIMARY KEY,
    Name VARCHAR(150) NOT NULL,
    -- CITEXT + LOWER garantem a RN-01/RN-04 (unicidade e padronizacao) no proprio banco
    Email CITEXT UNIQUE NOT NULL CHECK (Email = LOWER(Email)),
    PasswordHash VARCHAR(255) NOT NULL,
    Phone VARCHAR(20),
    Role VARCHAR(50) NOT NULL CHECK (Role IN ('AdminVoluntario', 'Residente', 'Coletor')),

    -- Dados de Endereco Base
    AddressStreet VARCHAR(255) NOT NULL,
    AddressNumber VARCHAR(50) NOT NULL,
    AddressComplement VARCHAR(150),
    AddressNeighborhood VARCHAR(150) NOT NULL,
    AddressZipCode VARCHAR(20) NOT NULL,
    AddressCity VARCHAR(150) NOT NULL,
    AddressState VARCHAR(2),

    -- Recuperacao de senha (RN-03): pergunta + resposta hasheada com Argon2
    SecretQuestion VARCHAR(255) NOT NULL,
    SecretAnswerHash VARCHAR(255) NOT NULL,

    -- Confianca e seguranca (requisito critico da pesquisa)
    PhotoUrl TEXT,                      -- foto de perfil (data URI ou URL)
    DocumentNumber VARCHAR(20),         -- CPF/CNPJ do coletor
    VehicleType VARCHAR(30) CHECK (VehicleType IN ('Carroca','Bicicleta','Moto','Carro','Caminhonete','Caminhao','APe')),
    VehiclePlate VARCHAR(10),           -- placa do veiculo (ou identificacao da carroca)
    CooperativeName VARCHAR(150),       -- cooperativa a qual o coletor pertence
    Bio VARCHAR(500),
    IsVerified BOOLEAN NOT NULL DEFAULT FALSE,   -- selo liberado pelo AdminVoluntario
    VerifiedAt TIMESTAMPTZ,
    VerifiedBy INT,

    -- Reputacao (denormalizada para leitura rapida nos paineis)
    RatingAverage NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (RatingAverage BETWEEN 0 AND 5),
    RatingCount INT NOT NULL DEFAULT 0,

    IsActive BOOLEAN NOT NULL DEFAULT TRUE,
    LastLoginAt TIMESTAMPTZ,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_users_verified_by FOREIGN KEY (VerifiedBy) REFERENCES Users(Id) ON DELETE SET NULL,
    -- Coletor so opera com veiculo declarado; o front cobra os demais dados de confianca
    CONSTRAINT chk_coletor_vehicle CHECK (Role <> 'Coletor' OR VehicleType IS NOT NULL)
);

CREATE INDEX idx_users_email ON Users(Email);
CREATE INDEX idx_users_role ON Users(Role);
CREATE INDEX idx_users_city_neighborhood ON Users(AddressCity, AddressNeighborhood);

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON Users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =================================================================================
-- 2. CATALOGO DE MATERIAIS
-- Substitui a string livre 'Plastico, Papelao' por dados consultaveis (relatorios
-- do Admin dependem disso) e carrega instrucoes de preparo para o Residente.
-- =================================================================================
CREATE TABLE Materials (
    Id SERIAL PRIMARY KEY,
    Slug VARCHAR(40) UNIQUE NOT NULL,
    Name VARCHAR(80) NOT NULL,
    Description VARCHAR(255),
    Icon VARCHAR(40) NOT NULL,          -- chave mapeada para react-icons no frontend
    ColorHex VARCHAR(7) NOT NULL,
    IsHighValue BOOLEAN NOT NULL DEFAULT FALSE,  -- eletronicos, oleo: destaque na UI
    AvgKgPerUnit NUMERIC(6,2) NOT NULL DEFAULT 1,-- base para estimar impacto ambiental
    SortOrder INT NOT NULL DEFAULT 0,
    IsActive BOOLEAN NOT NULL DEFAULT TRUE
);

-- =================================================================================
-- 3. COLETAS (Maquina de estados - RN-08)
-- =================================================================================
-- Codigo curto e legivel gerado pelo banco: livre de colisao e de corrida entre
-- instancias da API (ECO-1000, ECO-1001, ...).
CREATE SEQUENCE coleta_code_seq START WITH 4096;

CREATE TABLE Coletas (
    Id SERIAL PRIMARY KEY,
    PublicCode VARCHAR(12) UNIQUE NOT NULL
        DEFAULT ('ECO-' || UPPER(TO_HEX(NEXTVAL('coleta_code_seq')))),

    ResidenteId INT NOT NULL,
    ColetorId INT,                           -- NULO ate que um coletor aceite (RN-09)

    -- Informacoes do descarte
    VolumeCategory VARCHAR(50) NOT NULL CHECK (VolumeCategory IN ('Pequeno', 'Medio', 'Grande')),
    Observations TEXT,

    -- Janela de agendamento (pesquisa: 80% apontam falta de tempo como barreira)
    ScheduledDate DATE NOT NULL,
    ScheduledPeriod VARCHAR(20) NOT NULL CHECK (ScheduledPeriod IN ('Manha', 'Tarde', 'Noite')),

    Status VARCHAR(50) NOT NULL DEFAULT 'Pendente'
        CHECK (Status IN ('Pendente', 'EmAndamento', 'Concluida', 'Cancelada')),
    CancelReason VARCHAR(255),

    -- Snapshot do endereco de retirada (preserva o historico se o residente se mudar)
    PickupStreet VARCHAR(255) NOT NULL,
    PickupNumber VARCHAR(50) NOT NULL,
    PickupComplement VARCHAR(150),
    PickupNeighborhood VARCHAR(150) NOT NULL,
    PickupZipCode VARCHAR(20) NOT NULL,
    PickupCity VARCHAR(150) NOT NULL,

    -- Resultado da coleta
    CollectedWeightKg NUMERIC(8,2),

    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    AcceptedAt TIMESTAMPTZ,
    CompletedAt TIMESTAMPTZ,
    CancelledAt TIMESTAMPTZ,

    CONSTRAINT fk_coletas_residente FOREIGN KEY (ResidenteId) REFERENCES Users(Id) ON DELETE CASCADE,
    CONSTRAINT fk_coletas_coletor   FOREIGN KEY (ColetorId)   REFERENCES Users(Id) ON DELETE SET NULL,

    -- Coerencia da maquina de estados garantida pelo proprio banco
    CONSTRAINT chk_coleta_em_andamento CHECK (Status <> 'EmAndamento' OR (ColetorId IS NOT NULL AND AcceptedAt IS NOT NULL)),
    CONSTRAINT chk_coleta_concluida    CHECK (Status <> 'Concluida'   OR (ColetorId IS NOT NULL AND CompletedAt IS NOT NULL)),
    CONSTRAINT chk_coleta_cancelada    CHECK (Status <> 'Cancelada'   OR CancelledAt IS NOT NULL),
    CONSTRAINT chk_coleta_pendente     CHECK (Status <> 'Pendente'    OR ColetorId IS NULL)
);

CREATE INDEX idx_coletas_status ON Coletas(Status);
CREATE INDEX idx_coletas_residente_id ON Coletas(ResidenteId);
CREATE INDEX idx_coletas_coletor_id ON Coletas(ColetorId);
-- Mural do coletor: pendentes por regiao ordenadas por data de agendamento
CREATE INDEX idx_coletas_mural ON Coletas(Status, PickupCity, ScheduledDate) WHERE Status = 'Pendente';

CREATE TRIGGER trg_coletas_updated_at BEFORE UPDATE ON Coletas
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Materiais de cada coleta (N:N)
CREATE TABLE ColetaMaterials (
    ColetaId INT NOT NULL,
    MaterialId INT NOT NULL,
    PRIMARY KEY (ColetaId, MaterialId),
    CONSTRAINT fk_cm_coleta FOREIGN KEY (ColetaId) REFERENCES Coletas(Id) ON DELETE CASCADE,
    CONSTRAINT fk_cm_material FOREIGN KEY (MaterialId) REFERENCES Materials(Id) ON DELETE RESTRICT
);
CREATE INDEX idx_coleta_materials_material ON ColetaMaterials(MaterialId);

-- =================================================================================
-- 4. HISTORICO DE STATUS (trilha de auditoria do AdminVoluntario - RN-07)
-- =================================================================================
CREATE TABLE ColetaStatusHistory (
    Id SERIAL PRIMARY KEY,
    ColetaId INT NOT NULL,
    FromStatus VARCHAR(50),
    ToStatus VARCHAR(50) NOT NULL,
    ChangedByUserId INT,
    Note VARCHAR(255),
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_coleta FOREIGN KEY (ColetaId) REFERENCES Coletas(Id) ON DELETE CASCADE,
    CONSTRAINT fk_history_user FOREIGN KEY (ChangedByUserId) REFERENCES Users(Id) ON DELETE SET NULL
);
CREATE INDEX idx_history_coleta ON ColetaStatusHistory(ColetaId);

-- =================================================================================
-- 5. AVALIACOES (requisito critico de seguranca da pesquisa)
-- O residente avalia o coletor apos a conclusao. Uma avaliacao por coleta.
-- =================================================================================
CREATE TABLE Ratings (
    Id SERIAL PRIMARY KEY,
    ColetaId INT UNIQUE NOT NULL,
    RatedUserId INT NOT NULL,        -- coletor avaliado
    RatedByUserId INT NOT NULL,      -- residente que avaliou
    Score SMALLINT NOT NULL CHECK (Score BETWEEN 1 AND 5),
    Comment VARCHAR(500),
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rating_coleta FOREIGN KEY (ColetaId) REFERENCES Coletas(Id) ON DELETE CASCADE,
    CONSTRAINT fk_rating_rated FOREIGN KEY (RatedUserId) REFERENCES Users(Id) ON DELETE CASCADE,
    CONSTRAINT fk_rating_rater FOREIGN KEY (RatedByUserId) REFERENCES Users(Id) ON DELETE CASCADE
);
CREATE INDEX idx_ratings_rated_user ON Ratings(RatedUserId);

-- Recalcula a media do coletor a cada avaliacao inserida/alterada/removida
CREATE OR REPLACE FUNCTION refresh_user_rating()
RETURNS TRIGGER AS $$
DECLARE
    target INT;
BEGIN
    target := COALESCE(NEW.RatedUserId, OLD.RatedUserId);
    UPDATE Users u
       SET RatingAverage = COALESCE((SELECT ROUND(AVG(r.Score)::NUMERIC, 2) FROM Ratings r WHERE r.RatedUserId = target), 0),
           RatingCount   = (SELECT COUNT(*) FROM Ratings r WHERE r.RatedUserId = target)
     WHERE u.Id = target;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ratings_refresh
    AFTER INSERT OR UPDATE OR DELETE ON Ratings
    FOR EACH ROW EXECUTE FUNCTION refresh_user_rating();

-- =================================================================================
-- 6. NOTIFICACOES IN-APP
-- "O sistema notifica catadores ou cooperativas daquela regiao" (projeto.txt)
-- =================================================================================
CREATE TABLE Notifications (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL,
    Title VARCHAR(120) NOT NULL,
    Message VARCHAR(300) NOT NULL,
    Type VARCHAR(30) NOT NULL DEFAULT 'info' CHECK (Type IN ('info','success','warning','danger')),
    Link VARCHAR(200),
    ColetaId INT,
    IsRead BOOLEAN NOT NULL DEFAULT FALSE,
    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (UserId) REFERENCES Users(Id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_coleta FOREIGN KEY (ColetaId) REFERENCES Coletas(Id) ON DELETE CASCADE
);
CREATE INDEX idx_notifications_user_unread ON Notifications(UserId, IsRead, CreatedAt DESC);
