-- ============================================================================
-- PLADIPA Municipal - Plataforma Digital de Pacientes
-- Schema Relacional Completo (Baseado no ERDPlus + Documento de Visão)
-- ============================================================================

CREATE TABLE PERFIL (
    id_perfil INT AUTO_INCREMENT PRIMARY KEY,
    tipo_perfil VARCHAR(50) NOT NULL UNIQUE, -- 'GESTOR', 'ACS', 'ENFERMEIRO'
    descricao VARCHAR(255)
);

CREATE TABLE USUARIO (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    id_perfil INT NOT NULL,
    microarea VARCHAR(80), -- vinculo territorial do usuario (ACS)
    CONSTRAINT fk_usuario_perfil 
        FOREIGN KEY (id_perfil) REFERENCES PERFIL(id_perfil) 
        ON DELETE RESTRICT
);

CREATE TABLE PACIENTE (
    id_paciente INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf VARCHAR(11) NOT NULL UNIQUE,
    data_nascimento DATE NOT NULL,
    sexo CHAR(1) NOT NULL CHECK (sexo IN ('M', 'F', 'O')),
    telefone VARCHAR(20),
    endereco VARCHAR(255),
    fatores_risco TEXT,
    ultima_visita DATE,
    id_usuario INT NOT NULL,
    microarea VARCHAR(80), -- microarea territorial do paciente (RBAC por microarea)
    CONSTRAINT fk_paciente_usuario 
        FOREIGN KEY (id_usuario) REFERENCES USUARIO(id_usuario) 
        ON DELETE RESTRICT,
    CONSTRAINT chk_data_nascimento 
        CHECK (data_nascimento <= CURRENT_DATE)
);

CREATE TABLE TRATAMENTO (
    id_tratamento INT AUTO_INCREMENT PRIMARY KEY,
    nome_tratamento VARCHAR(150) NOT NULL,
    condicao_relacionada VARCHAR(150),
    descricao TEXT,
    orientacoes_gerais TEXT,
    id_paciente INT NOT NULL,
    CONSTRAINT fk_tratamento_paciente 
        FOREIGN KEY (id_paciente) REFERENCES PACIENTE(id_paciente) 
        ON DELETE CASCADE
);

CREATE TABLE MEDICACAO (
    id_medicacao INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    principio_ativo VARCHAR(150),
    concentracao VARCHAR(80),
    forma_farmaceutica VARCHAR(80),
    dosagem VARCHAR(80) NOT NULL,
    frequencia VARCHAR(100) NOT NULL,
    via_administracao VARCHAR(80),
    id_tratamento INT NOT NULL,
    CONSTRAINT fk_medicacao_tratamento 
        FOREIGN KEY (id_tratamento) REFERENCES TRATAMENTO(id_tratamento) 
        ON DELETE CASCADE
);

-- Índices de Performance (R11, F05, F07, F08)
CREATE INDEX idx_usuario_microarea ON USUARIO(microarea);
CREATE INDEX idx_paciente_microarea ON PACIENTE(microarea);
CREATE INDEX idx_paciente_nome ON PACIENTE(nome);
CREATE INDEX idx_paciente_nome_busca ON PACIENTE(nome COLLATE NOCASE); -- Busca textual case-insensitive (F05)
CREATE INDEX idx_paciente_sexo ON PACIENTE(sexo);
CREATE INDEX idx_paciente_ultima_visita ON PACIENTE(ultima_visita);
CREATE INDEX idx_tratamento_paciente ON TRATAMENTO(id_paciente);
CREATE INDEX idx_medicacao_tratamento ON MEDICACAO(id_tratamento);

-- Perfis Iniciais (Seed)
INSERT INTO PERFIL (tipo_perfil, descricao) VALUES
    ('GESTOR', 'Gestor das Informações: cadastra, edita, exclui e consulta pacientes, tratamentos e medicações.'),
    ('ACS', 'Agente Comunitário de Saúde: pesquisa, filtra e visualiza pacientes, tratamentos e medicações.'),
    ('ENFERMEIRO', 'Enfermeiro: pesquisa, filtra e visualiza pacientes, tratamentos e medicações.');