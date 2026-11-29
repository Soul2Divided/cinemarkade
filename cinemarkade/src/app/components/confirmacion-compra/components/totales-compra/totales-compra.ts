import { ImporteDescuentoPipe } from '../../../../shared/importe-descuento.pipe';
import { Component, input } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { TotalesResumenCompra } from '../../../../core/compra/resumen-compra.model';

@Component({
    selector: 'app-totales-compra',
    imports: [CurrencyPipe, DecimalPipe, ImporteDescuentoPipe],
    templateUrl: './totales-compra.html',
    styleUrl: './totales-compra.scss',
})
export class TotalesCompra {
    readonly datos = input.required<TotalesResumenCompra>();
    readonly confirmada = input(false);
    readonly importeConfirmado = input<number>();
}
