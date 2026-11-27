# paleta-clinica-basica Specification

## Purpose
Estabelecer uma paleta visual básica, limpa e minimalista (azul médico, branco, cinza claro e detalhes em verde suave) inspirada na referência clínica enviada pelo usuário.

## Requirements

### Requirement: Paleta Clínica Minimalista (Azul, Branco e Verde Suave)
A interface web DEVE utilizar azul médico (`#1e56a0`) na barra lateral esquerda, branco puro (`#ffffff`) nos cards e cabeçalho, fundo geral cinza-azulado muito claro (`#f4f7fb`) e alternância discreta entre azul (`#2563eb`) e verde esmeralda (`#10b981`) nos ícones de KPIs e séries dos gráficos Chart.js, removendo blocos grandes em vermelho.

#### Scenario: Renderização limpa do dashboard
- **WHEN** o usuário autenticado acessa o dashboard
- **THEN** a tela exibe visual leve, sem excesso de cores saturadas, com sidebar azul, cards brancos e gráficos equilibrados em azul e verde suave.

### Requirement: Botões Simples e Discretos
Os botões da interface DEVEM seguir padrão minimalista:
- Ação principal (`+ Novo Paciente`, `Salvar`): fundo azul médico (`#1e56a0` / `#2563eb`) com texto branco.
- Ações secundárias (`Editar`, `Cancelar`, `Limpar Filtro`): fundo branco com borda cinza suave (`#cbd5e1`) e texto escuro.
- Ação de exclusão (`Excluir`): texto vermelho (`#dc2626`) com fundo branco ou vermelho bem claro (`#fef2f2`), sem blocos vermelhos pesados.

#### Scenario: Interação com botões na interface
- **WHEN** o usuário visualiza formulários e tabelas
- **THEN** apenas o botão principal se destaca em azul sólido, enquanto os demais permanecem limpos e discretos.
