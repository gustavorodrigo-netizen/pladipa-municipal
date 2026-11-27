# language: pt
Funcionalidade: F08 - Visualização de Medicações e Tratamentos por ACS e Enfermeiros

  Cenário: Enfermeiro visualiza tratamentos e medicações de um paciente
    Dado que estou autenticado com o perfil "ENFERMEIRO"
    E o paciente "Maria Silva" possui o tratamento "Controle Pressórico" com a medicação "Losartana Potássica"
    Quando acesso a página de detalhes "/pacientes/1"
    Então devo visualizar os dados do tratamento e os detalhes da medicação (princípio ativo, concentração, forma farmacêutica, dosagem, frequência e via de administração)
    E não devo visualizar botões para adicionar, editar ou excluir tratamentos ou medicações