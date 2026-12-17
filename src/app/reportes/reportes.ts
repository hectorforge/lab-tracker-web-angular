import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import { ApiService } from '../core/services/api.service';
import { LaboratorioService } from '../core/services/laboratorio.service';
import { EquipoService } from '../core/services/equipo.service';
import { FormatoReporte, ReporteService } from '../core/services/reporte.service';
import { NotifyService } from '../core/services/notify.service';
import { Equipo, Laboratorio, Pagina, ResultadoReporte } from '../core/models/modelos';

interface HorarioOpcion {
  id: number;
  nombre_turno: string;
  docente_responsable: string;
  fecha: string;
}

@Component({
  selector: 'app-reportes',
  imports: [
    DatePipe,
    FormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
  ],
  template: `
    <div class="space-y-6">
      <!-- Encabezado -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 class="text-2xl font-bold text-ink tracking-tight">Reportes Institucionales</h1>
          <p class="text-sm text-muted mt-0.5">
            Generación y descarga directa de reportes en Excel (.xlsx) y PDF (.pdf)
          </p>
        </div>
        <span
          class="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          <mat-icon class="text-base! w-4! h-4!">verified_user</mat-icon>
          Acceso Admin y Gestión
        </span>
      </div>

      <!-- Tarjetas de reportes -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <!-- 1. Equipos -->
        <section class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between gap-4">
          <div class="space-y-4">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <mat-icon>computer</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-ink">Inventario de Equipos</h2>
                <p class="text-xs text-muted mt-0.5">
                  Código patrimonial, categoría, marca, modelo, estado, ubicación, costo y fecha de adquisición.
                </p>
              </div>
            </div>

            <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
              <mat-label>Filtrar por laboratorio (opcional)</mat-label>
              <mat-select [(ngModel)]="filtroEquiposLabId">
                <mat-option [value]="null">Todos los laboratorios</mat-option>
                @for (lab of laboratorios(); track lab.id) {
                  <mat-option [value]="lab.id">{{ lab.codigo }} — {{ lab.nombre }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>

          <div class="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              (click)="descargarEquipos('excel')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">table_view</mat-icon>
              <span>{{ generando() === 'equipos-excel' ? 'Generando...' : 'Excel (.xlsx)' }}</span>
            </button>
            <button
              type="button"
              (click)="descargarEquipos('pdf')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">picture_as_pdf</mat-icon>
              <span>{{ generando() === 'equipos-pdf' ? 'Generando...' : 'PDF (.pdf)' }}</span>
            </button>
          </div>
        </section>

        <!-- 2. Incidencias -->
        <section class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between gap-4">
          <div class="space-y-4">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <mat-icon>report_problem</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-ink">Incidencias y Mantenimiento</h2>
                <p class="text-xs text-muted mt-0.5">
                  Historial de fallas reportadas, prioridad, estado de atención, fechas y activo afectado.
                </p>
              </div>
            </div>

            <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
              <mat-label>Filtrar por equipo (opcional)</mat-label>
              <mat-select [(ngModel)]="filtroIncidenciasEquipoId">
                <mat-option [value]="null">Todos los equipos</mat-option>
                @for (eq of equipos(); track eq.id) {
                  <mat-option [value]="eq.id">
                    {{ eq.codigo_patrimonial }} — {{ eq.marca }} {{ eq.modelo }}
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>

          <div class="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              (click)="descargarIncidencias('excel')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">table_view</mat-icon>
              <span>{{ generando() === 'incidencias-excel' ? 'Generando...' : 'Excel (.xlsx)' }}</span>
            </button>
            <button
              type="button"
              (click)="descargarIncidencias('pdf')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">picture_as_pdf</mat-icon>
              <span>{{ generando() === 'incidencias-pdf' ? 'Generando...' : 'PDF (.pdf)' }}</span>
            </button>
          </div>
        </section>

        <!-- 3. Horarios -->
        <section class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between gap-4">
          <div class="space-y-4">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <mat-icon>event</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-ink">Horarios y Asignaciones</h2>
                <p class="text-xs text-muted mt-0.5">
                  Turnos programados, docente responsable, rango horario, estado y puestos asignados.
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Laboratorio (opcional)</mat-label>
                <mat-select [(ngModel)]="filtroHorariosLabId">
                  <mat-option [value]="null">Todos</mat-option>
                  @for (lab of laboratorios(); track lab.id) {
                    <mat-option [value]="lab.id">{{ lab.codigo }} — {{ lab.nombre }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Fecha desde (opcional)</mat-label>
                <input matInput type="date" [(ngModel)]="filtroHorariosFechaDesde" />
              </mat-form-field>
            </div>
          </div>

          <div class="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              (click)="descargarHorarios('excel')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">table_view</mat-icon>
              <span>{{ generando() === 'horarios-excel' ? 'Generando...' : 'Excel (.xlsx)' }}</span>
            </button>
            <button
              type="button"
              (click)="descargarHorarios('pdf')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">picture_as_pdf</mat-icon>
              <span>{{ generando() === 'horarios-pdf' ? 'Generando...' : 'PDF (.pdf)' }}</span>
            </button>
          </div>
        </section>

        <!-- 4. Matrículas -->
        <section class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between gap-4">
          <div class="space-y-4">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <mat-icon>school</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-ink">Matrículas por Turno</h2>
                <p class="text-xs text-muted mt-0.5">
                  Nómina de estudiantes matriculados: código, nombres, apellidos, carrera y estado.
                </p>
              </div>
            </div>

            <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
              <mat-label>Filtrar por horario / turno (opcional)</mat-label>
              <mat-select [(ngModel)]="filtroMatriculasHorarioId">
                <mat-option [value]="null">Todos los turnos</mat-option>
                @for (h of horarios(); track h.id) {
                  <mat-option [value]="h.id">
                    {{ h.nombre_turno }} · {{ h.fecha }} ({{ h.docente_responsable }})
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>

          <div class="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              (click)="descargarMatriculas('excel')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">table_view</mat-icon>
              <span>{{ generando() === 'matriculas-excel' ? 'Generando...' : 'Excel (.xlsx)' }}</span>
            </button>
            <button
              type="button"
              (click)="descargarMatriculas('pdf')"
              [disabled]="!!generando()"
              class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
              <mat-icon class="text-base! w-4! h-4!">picture_as_pdf</mat-icon>
              <span>{{ generando() === 'matriculas-pdf' ? 'Generando...' : 'PDF (.pdf)' }}</span>
            </button>
          </div>
        </section>

        <!-- 5. Laboratorios -->
        <section class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between gap-4 lg:col-span-2">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div class="flex items-start gap-3">
              <div class="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <mat-icon>science</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-ink">Estado General de Laboratorios</h2>
                <p class="text-xs text-muted mt-0.5">
                  Resumen institucional con código, nombre, ubicación, capacidad de puestos y disponibilidad actual.
                </p>
              </div>
            </div>

            <div class="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                (click)="descargarLaboratorios('excel')"
                [disabled]="!!generando()"
                class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
                <mat-icon class="text-base! w-4! h-4!">table_view</mat-icon>
                <span>{{ generando() === 'laboratorios-excel' ? 'Generando...' : 'Excel (.xlsx)' }}</span>
              </button>
              <button
                type="button"
                (click)="descargarLaboratorios('pdf')"
                [disabled]="!!generando()"
                class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50">
                <mat-icon class="text-base! w-4! h-4!">picture_as_pdf</mat-icon>
                <span>{{ generando() === 'laboratorios-pdf' ? 'Generando...' : 'PDF (.pdf)' }}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- Historial de descargas de la sesión -->
      @if (historial().length > 0) {
        <section class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <mat-icon class="text-primary! text-xl! w-5! h-5!">history</mat-icon>
              <h3 class="text-sm font-bold text-ink">Generados en esta sesión</h3>
            </div>
            <span class="text-xs text-muted">{{ historial().length }} archivo(s)</span>
          </div>

          <div class="divide-y divide-slate-100">
            @for (item of historial(); track item.archivo_nombre) {
              <div class="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/60">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-ink truncate">{{ item.archivo_nombre }}</p>
                  <p class="text-xs text-muted">
                    {{ item.tipo_reporte }} · {{ item.total_registros }} registro(s) ·
                    {{ item.fecha_generacion | date: 'dd/MM/yyyy HH:mm' }}
                  </p>
                </div>

                <div class="flex items-center gap-2">
                  <span
                    class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase"
                    [class.bg-emerald-50]="item.formato === 'excel'"
                    [class.text-emerald-700]="item.formato === 'excel'"
                    [class.bg-rose-50]="item.formato === 'pdf'"
                    [class.text-rose-700]="item.formato === 'pdf'">
                    {{ item.formato }}
                  </span>
                  <button
                    type="button"
                    (click)="redescargar(item.archivo_nombre)"
                    class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-primary hover:text-primary text-xs font-medium text-ink transition-colors cursor-pointer">
                    <mat-icon class="text-base! w-4! h-4!">download</mat-icon>
                    <span>Descargar</span>
                  </button>
                </div>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class Reportes implements OnInit {
  private reporteService = inject(ReporteService);
  private labService = inject(LaboratorioService);
  private equipoService = inject(EquipoService);
  private api = inject(ApiService);
  private notify = inject(NotifyService);

  
  laboratorios = signal<Laboratorio[]>([]);
  equipos = signal<Equipo[]>([]);
  horarios = signal<HorarioOpcion[]>([]);
  generando = signal<string | null>(null);
  historial = signal<ResultadoReporte[]>([]);

  filtroEquiposLabId: number | null = null;
  filtroIncidenciasEquipoId: number | null = null;
  filtroHorariosLabId: number | null = null;
  filtroHorariosFechaDesde = '';
  filtroMatriculasHorarioId: number | null = null;

  ngOnInit() {
    this.labService.getListadoCompleto().subscribe({
      next: (labs) => this.laboratorios.set(labs),
      error: () => {},
    });
    this.equipoService.getListadoCompleto().subscribe({
      next: (eqs) => this.equipos.set(eqs),
      error: () => {},
    });
    this.api
      .get<Pagina<HorarioOpcion>>('/horarios/', { pagina: 1, tamano_pagina: 100 })
      .subscribe({
        next: (p) => this.horarios.set(p.items),
        error: () => {},
      });
  }

  descargarEquipos(formato: FormatoReporte) {
    this.ejecutar(
      `equipos-${formato}`,
      this.reporteService.generarEquipos(formato, this.filtroEquiposLabId)
    );
  }

  descargarIncidencias(formato: FormatoReporte) {
    this.ejecutar(
      `incidencias-${formato}`,
      this.reporteService.generarIncidencias(formato, this.filtroIncidenciasEquipoId)
    );
  }

  descargarHorarios(formato: FormatoReporte) {
    this.ejecutar(
      `horarios-${formato}`,
      this.reporteService.generarHorarios(
        formato,
        this.filtroHorariosLabId,
        this.filtroHorariosFechaDesde || null
      )
    );
  }

  descargarMatriculas(formato: FormatoReporte) {
    this.ejecutar(
      `matriculas-${formato}`,
      this.reporteService.generarMatriculas(formato, this.filtroMatriculasHorarioId)
    );
  }

  descargarLaboratorios(formato: FormatoReporte) {
    this.ejecutar(`laboratorios-${formato}`, this.reporteService.generarLaboratorios(formato));
  }

  redescargar(nombreArchivo: string) {
    this.reporteService.descargarArchivo(nombreArchivo).subscribe({
      error: (err) => this.notify.error(err),
    });
  }

  private ejecutar(
    clave: string,
    peticion$: ReturnType<ReporteService['generarLaboratorios']>
  ) {
    this.generando.set(clave);
    this.reporteService.generarYDescargar(peticion$).subscribe({
      next: (res) => {
        this.generando.set(null);
        this.historial.update((lista) => [res, ...lista]);
        this.notify.ok(
          `Reporte descargado (${res.total_registros} registros · ${res.formato.toUpperCase()})`
        );
      },
      error: (err) => {
        this.generando.set(null);
        this.notify.error(err);
      },
    });
  }
}