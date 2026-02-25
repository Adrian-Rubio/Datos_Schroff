@echo off
echo ===================================================
echo     Iniciando Servidor del Catalogo Schroff
echo ===================================================
echo.
echo Version Portable - No requiere Python instalado!
echo.
echo Abriendo el navegador web...
echo.
echo Para APAGAR el servidor, simplemente cierra esta ventana.
echo.

:: Abrir el navegador en la URL correcta
start http://localhost:8080/frontend/index.html

:: Iniciar el servidor local usando el Python portable de la carpeta
cd "%~dp0"
python-portable\python.exe -m http.server 8080

pause
