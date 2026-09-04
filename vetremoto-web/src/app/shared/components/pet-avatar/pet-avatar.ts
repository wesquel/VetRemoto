import { Component, effect, input, signal } from '@angular/core';

/**
 * Foto do pet com fallback para um ícone quando não há foto ou a URL não
 * carrega. Necessário porque, no ambiente local, `photo_url` vem no esquema
 * `local-dev://...` (stub de `LocalFileStorageService` — sem S3/CloudFront
 * real até a Fase 6 do backend), que o navegador não consegue buscar; em
 * produção (URL assinada de verdade) o `<img>` funciona sem nenhuma mudança.
 */
@Component({
  imports: [],
  selector: 'app-pet-avatar',
  styleUrl: './pet-avatar.scss',
  templateUrl: './pet-avatar.html',
})
export class PetAvatar {
  readonly photoUrl = input<string>();
  /** `s` 40px (default, listas densas), `m` 56px, `l` 72px (card / preview). */
  readonly size = input<'s' | 'm' | 'l'>('s');

  protected readonly broken = signal(false);

  constructor() {
    effect(() => {
      this.photoUrl();
      this.broken.set(false);
    });
  }

  protected onError(): void {
    this.broken.set(true);
  }
}
