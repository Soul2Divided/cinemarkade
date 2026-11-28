import { Pipe, PipeTransform } from '@angular/core';

export function calcularImporteDescuento(base: number, porcentaje = 0): number {
    return Math.round(base * porcentaje) / 100;
}

@Pipe({ name: 'importeDescuento' })
export class ImporteDescuentoPipe implements PipeTransform {
    transform(base: number, porcentaje?: number): number {
        return calcularImporteDescuento(base, porcentaje);
    }
}
