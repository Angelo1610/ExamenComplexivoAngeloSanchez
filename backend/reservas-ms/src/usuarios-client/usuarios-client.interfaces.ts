export interface LoginUsuarioResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: {
    id: string;
    username: string;
    primerNombre: string;
    apellido: string;
    correoElectronico: string;
    roles: string[];
    estado: string;
  };
}
