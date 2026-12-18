import { Controller, Get, UseGuards } from '@nestjs/common';
import { SancionesService } from './sanciones.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('usuarios')
@UseGuards(JwtAuthGuard)
export class SancionesController {
  constructor(private readonly sancionesService: SancionesService) {}

  /** La situación propia. No hay ruta para consultar la de otra persona. */
  @Get('me/sanciones')
  async misSanciones(@CurrentUser() user: any) {
    return this.sancionesService.situacionDe(user.userId);
  }
}

/**
 * Los números del régimen de sanciones: días de restricción y personas para la
 * suspensión. No dicen nada de nadie; los pide la app para advertir antes de
 * firmar.
 */
@Controller('sanciones')
@UseGuards(JwtAuthGuard)
export class RegimenDeSancionesController {
  constructor(private readonly sancionesService: SancionesService) {}

  @Get('regimen')
  regimen() {
    return this.sancionesService.regimen();
  }
}
