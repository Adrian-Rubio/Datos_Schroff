@echo off
echo ===================================================
echo     Iniciando Servidor del Catalogo Schroff
echo ===================================================
echo.
echo Abriendo el navegador web...
echo (Si la pagina no carga al instante, actualizala con F5)
echo.
echo Para APAGAR el servidor, simplemente cierra esta ventana.
echo.

:: Abrir el navegador en la URL correcta
start http://localhost:8080/frontend/index.html

:: Iniciar el servidor local de Python en el puerto 8080
:: (Se queda ejecutando en esta misma ventana)
python -m http.server 8080

pause
