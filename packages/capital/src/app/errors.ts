/** Erros de aplicação com status HTTP associado, para a borda traduzir. */

export class AppError extends Error {
  readonly status: number;
  readonly codigo: string;

  constructor(codigo: string, mensagem: string, status: number) {
    super(mensagem);
    this.name = new.target.name;
    this.codigo = codigo;
    this.status = status;
  }
}

/** Entrada malformada ou regra de negócio violada. */
export class ValidationError extends AppError {
  constructor(mensagem: string) {
    super('validacao', mensagem, 400);
  }
}

/** Recurso inexistente — ou existente em outra clínica, o que dá no mesmo. */
export class NotFoundError extends AppError {
  constructor(recurso: string, id: string) {
    super('nao_encontrado', `${recurso} "${id}" não encontrado`, 404);
  }
}

/** Operação impossível no estado atual do recurso. */
export class ConflictError extends AppError {
  constructor(mensagem: string) {
    super('conflito', mensagem, 409);
  }
}
