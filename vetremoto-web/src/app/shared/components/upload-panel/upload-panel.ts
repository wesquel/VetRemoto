import { Component, input, output } from '@angular/core';
import { DsIconButton } from '../../ui/icon-button/ds-icon-button';

export interface UploadPanelFile {
  /** Texto exibido para o arquivo (nome do arquivo ou rótulo amigável). */
  name: string;
  /** Se presente, o nome vira um link que abre o arquivo em nova aba. */
  href?: string;
}

/**
 * Painel visual para áreas de anexo de arquivo. Dá a elas uma moldura própria
 * (borda tracejada + fundo levemente destacado) pra não se confundirem com o
 * card/página em volta — antes eram só um botão solto + texto de ajuda.
 *
 * Não cuida do `<input type="file">` nem do envio: cada tela projeta o próprio
 * gatilho (input + botão) no slot padrão e passa a lista já pronta em `files`.
 * `removable` liga o "x" por item, que emite `remove` com o índice.
 */
@Component({
  imports: [DsIconButton],
  selector: 'app-upload-panel',
  styleUrl: './upload-panel.scss',
  templateUrl: './upload-panel.html',
})
export class UploadPanel {
  readonly title = input('Documentos e imagens');
  readonly icon = input('paperclip');
  readonly hint = input<string>();
  readonly files = input<UploadPanelFile[]>([]);
  readonly emptyText = input<string>();
  readonly removable = input(false);

  readonly remove = output<number>();
}
