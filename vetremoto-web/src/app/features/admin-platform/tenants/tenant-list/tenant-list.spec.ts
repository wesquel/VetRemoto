import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TenantList } from './tenant-list';
import { TenantService } from '../tenant.service';
import { TenantSummaryResponse } from '../../../../shared/models/tenant.model';

describe('TenantList', () => {
  it('shows the empty state when there are no tenants', async () => {
    await TestBed.configureTestingModule({
      imports: [TenantList],
      providers: [{ provide: TenantService, useValue: { list: () => of([]) } }],
    }).compileComponents();

    const fixture: ComponentFixture<TenantList> = TestBed.createComponent(TenantList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum município cadastrado ainda');
  });

  it('renders a row per tenant', async () => {
    const tenant: TenantSummaryResponse = {
      id: 't1',
      name: 'Prefeitura de João Pessoa',
      slug: 'joaopessoa',
      status: 'active',
    };

    await TestBed.configureTestingModule({
      imports: [TenantList],
      providers: [{ provide: TenantService, useValue: { list: () => of([tenant]) } }],
    }).compileComponents();

    const fixture: ComponentFixture<TenantList> = TestBed.createComponent(TenantList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Prefeitura de João Pessoa');
    expect(fixture.nativeElement.textContent).toContain('joaopessoa');
  });
});
