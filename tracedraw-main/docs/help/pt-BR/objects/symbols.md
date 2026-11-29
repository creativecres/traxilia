# Símbolos

> *Tradução automática: esta página pode estar atrasada em relação à versão em inglês.*

Um **símbolo** é um objeto que você define uma vez e coloca muitas vezes. Cada
cópia, chamada **instância**, é um vínculo com a definição: edite a definição e
todas as instâncias mudam. Os símbolos deixam os arquivos pequenos e as partes
repetidas iguais. Eles ficam listados no painel [[docker.symbols]]
(<kbd>Ctrl+F3</kbd>).

![O painel Símbolos](../../img/objects-symbols.png)

## Criar um símbolo {#create}

1. Selecione os objetos que formam o símbolo.
2. Clique em [[docker.new_symbol]] no painel [[docker.symbols]], ou escolha
   [[menu.object > menu.object.symbol > menu.object.symbol_new]] ou
   [[menu.object > menu.object.create > menu.object.create_symbol]].

A seleção passa a ser a primeira instância do novo símbolo.

## Colocar instâncias {#insert}

O painel lista os símbolos do desenho, cada um com o número de instâncias.
Clique em [[docker.insert]] ao lado de um símbolo para colocar uma nova
instância, ou escolha
[[menu.object > menu.object.symbol > menu.object.symbol_insert]]. As instâncias
podem ser movidas, escalonadas e giradas como qualquer objeto.

Uma instância copiada em um desenho e colada em outro leva o símbolo junto (e
os símbolos que ela mostra), então aparece com os mesmos objetos lá. Colar de
novo reaproveita o símbolo já trazido.

## Transformar instâncias em objetos de novo {#revert}

Selecione instâncias e clique em [[docker.revert_to_objects]], ou escolha
[[menu.object > menu.object.symbol > menu.object.symbol_revert]]. Elas viram
objetos comuns que não acompanham mais o símbolo.

## Editar a definição {#edit}

Clique em [[docker.edit_symbol]] ao lado de um símbolo no painel
[[docker.symbols]]: sua definição abre na página como uma forma comum,
pronta para editar como qualquer objeto. Clique em [[docker.finish_editing]]
para torná-la a nova definição (todas as instâncias acompanham) ou em
[[docker.cancel_editing]] para descartar as alterações. Só um símbolo é
editado por vez.

## Renomear, atualizar e excluir {#manage}

O painel [[docker.symbols]] gerencia cada símbolo:

- **Renomear**: clique no nome do símbolo e digite um novo. Todas as
  instâncias acompanham, pois referenciam a definição, não o nome.
- **Atualizar**: selecione as instâncias do símbolo junto com os objetos
  que devem formar a nova definição e clique em [[docker.update_symbol]].
  As instâncias permanecem e mostram a nova definição. Instâncias de dois
  símbolos diferentes não podem ser atualizadas ao mesmo tempo.
- **Duplicar** copia a definição para um novo símbolo que edita por conta
  própria.
- **Variante** cria uma cópia vinculada: sua definição é uma instância do
  símbolo base, então toda edição da base chega à variante enquanto ela
  mantém o próprio nome. Para um visual diferente, use Duplicar.
- **Recolorir uma instância**: com uma instância selecionada, escolher um
  preenchimento ou contorno repinta a instância inteira — a substituição
  fica na instância e acompanha as edições da definição. Escolher nenhum
  preenchimento limpa a substituição em vez de não pintar nada.
- **Shelf** guarda a definição no Shelf como item de biblioteca; colocá-la
  em qualquer desenho adiciona o símbolo e uma instância dele.
- **Substituir** transforma as instâncias selecionadas do símbolo em
  instâncias de outro, escolhido no pop-up, mantendo posição e atributos;
  o símbolo antigo continua definido.
- **Excluir**: clique em [[docker.delete_symbol]]. Só funciona enquanto
  não restar nenhuma instância do símbolo no desenho; o botão diz quantas
  instâncias o usam e fica indisponível até que sejam revertidas ou
  excluídas. Excluir um símbolo renumera os seguintes, então suas
  instâncias continuam funcionando.

## Design DNA {#dna}

Abaixo da lista de símbolos, o **Design DNA** guarda instantâneas das
decisões de design do desenho: sua paleta, estilos de cor, estilos de
objeto e símbolos.

- **Capturar DNA** armazena as listas atuais como uma instantânea chamada
  "DNA n".
- **Aplicar** adiciona o que a instantânea tem e o desenho não tem: cores
  da paleta, estilos e definições de símbolo. Nunca muda a arte e nunca
  duplica o que o desenho já tem, então é seguro aplicar duas vezes.
  Símbolos que mostram outros símbolos vêm com suas referências
  reapontadas para a lista do próprio desenho.
- **Excluir** remove a instantânea; desfazer a restaura.

As instantâneas são salvas com o documento, então um DNA capturado em um
desenho pode ser exportado com ele e aplicado em outro.
