# language: pt
Funcionalidade: F09 - Adicionar, Editar e Excluir Medicações pelo Gestor

  Cenário: Gestor vincula tratamento e medicação a um paciente
    Dado que estou autenticado com o perfil "GESTOR"
    Quando acesso os detalhes do paciente "Maria Silva"
    E adiciono o tratamento "Controle Glicêmico" para a condição "Diabetes Tipo 2"
    E adiciono a medicação "Metformina", princípio ativo "Cloridrato de Metformina", concentração "850mg", forma farmacêutica "Comprimido", dosagem "1 comprimido", frequência "2x ao dia", via "Oral"
    Então o tratamento e a medicação devem ser salvos e exibidos no perfil do paciente

  Cenário: Gestor edita e exclui uma medicação cadastrada
    Dado que estou autenticado com o perfil "GESTOR"
    E o paciente "Maria Silva" possui a medicação "Metformina" cadastrada
    Quando edito a frequência da medicação para "3x ao dia"
    Então a alteração deve ser salva com sucesso
    Quando clico em excluir a medicação e confirmo a ação
    Então a medicação deve ser removida do tratamento do paciente