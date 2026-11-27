# language: pt
Funcionalidade: F02, F03, F04 - Gerenciamento de Pacientes pelo Gestor

  Cenário: Gestor cadastra um novo paciente com sucesso
    Dado que estou autenticado com o perfil "GESTOR"
    Quando acesso "/pacientes/novo"
    E preencho nome "Maria Silva", CPF "11122233344", data de nascimento "1985-04-12", sexo "F", telefone "98999990000", endereço "Rua A, 10", fatores de risco "Hipertensão" e última visita "2026-09-15"
    E clico em "Salvar Paciente"
    Então o paciente "Maria Silva" deve ser cadastrado e exibido na listagem

  Cenário: Impedimento de cadastro com CPF duplicado
    Dado que estou autenticado com o perfil "GESTOR"
    E já existe um paciente cadastrado com o CPF "11122233344"
    Quando tento cadastrar outro paciente com o mesmo CPF "11122233344"
    Então o sistema deve impedir o salvamento
    E exibir uma mensagem informando que o CPF já está cadastrado

  Cenário: Gestor edita e exclui um registro de paciente
    Dado que estou autenticado com o perfil "GESTOR"
    E existe o paciente "João Santos" cadastrado
    Quando atualizo seu telefone e confirmo a alteração
    Então os novos dados devem ser salvos
    Quando seleciono a opção "Excluir" e confirmo no modal
    Então o registro de "João Santos" deve ser removido do sistema