# language: pt
Funcionalidade: F01 - Autenticação e Controle de Acesso por Perfil

  Cenário: Autenticação bem-sucedida de Gestor das Informações
    Dado que estou na página "/login"
    Quando informo o e-mail e a senha válidos de um usuário com perfil "GESTOR"
    Então devo ser redirecionado para "/pacientes"
    E o sistema deve exibir o botão "+ Novo Paciente"

  Cenário: Autenticação bem-sucedida de ACS ou Enfermeiro
    Dado que estou na página "/login"
    Quando informo o e-mail e a senha válidos de um usuário com perfil "ENFERMEIRO"
    Então devo ser redirecionado para "/pacientes"
    E não devo visualizar botões de cadastro, edição ou exclusão

  Cenário: Bloqueio de acesso não autenticado
    Dado que não estou autenticado no sistema
    Quando tento acessar diretamente a rota "/pacientes"
    Então devo ser redirecionado para "/login"