# language: pt
Funcionalidade: F05, F06, F07 - Pesquisa, Visualização e Filtros de Pacientes

  Cenário: ACS pesquisa paciente por nome ou CPF e aplica filtros
    Dado que estou autenticado com o perfil "ACS"
    E existem múltiplos pacientes cadastrados na base
    Quando digito "Maria" no campo de pesquisa
    E seleciono o filtro de sexo "F"
    Então o sistema deve exibir rapidamente apenas os pacientes correspondentes
    E a coluna de ações deve exibir exclusivamente o botão "Visualizar"

  Cenário: Bloqueio de requisição de escrita enviada por ACS ou Enfermeiro
    Dado que estou autenticado com o perfil "ACS"
    Quando envio uma requisição "DELETE" ou "PUT" para "/api/pacientes/1"
    Então a API deve rejeitar a operação com status 403 Forbidden