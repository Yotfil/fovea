// Constantes calibrables del motor RSVP. Único lugar donde se ajustan
// rangos y multiplicadores (docs/02); el resto del core las importa de aquí.

// Rangos duros (docs/02 §2.1). Amarrados por WPM = chunkSize × 60000 / durationMs.
export const CHUNK_SIZE_MIN = 1;
export const CHUNK_SIZE_MAX = 5;
export const DURATION_MS_MIN = 100;
export const DURATION_MS_MAX = 2000;
export const WPM_MIN = 60;
export const WPM_MAX = 1000;

// Multiplicadores de pausa (docs/02 §2.3), evaluados sobre el último token
// del chunk. Alargan la duración del chunk sin alterar el WPM nominal.
export const MULTIPLICADOR_PAUSA_MENOR = 1.5; // termina en , ; :
export const MULTIPLICADOR_FIN_DE_FRASE = 2.0; // termina en . ? ! …
export const MULTIPLICADOR_FIN_DE_PARRAFO = 2.5; // sustituye al de fin de frase, no se acumula
export const MULTIPLICADOR_PALABRA_LARGA = 1.3; // acumulable; aplica solo con chunkSize=1
export const UMBRAL_PALABRA_LARGA = 12; // caracteres a partir de los cuales una palabra es "larga"

// Cuenta regresiva del scheduler (docs/02 §2.4), al iniciar y al reanudar.
// Timing calibrable: se muestra cada paso durante DURACION_CUENTA_REGRESIVA_MS.
export const PASOS_CUENTA_REGRESIVA = 3; // 3 · 2 · 1
export const DURACION_CUENTA_REGRESIVA_MS = 1000; // ms por paso

// Umbrales de sesión válida (docs/02 §2.5). Una sesión se persiste solo si
// cumple AMBOS: tiempo activo suficiente Y palabras netas suficientes.
export const SESION_VALIDA_MS_MIN = 60000; // 60 s de tiempo activo
export const SESION_VALIDA_PALABRAS_MIN = 200; // palabras netas
