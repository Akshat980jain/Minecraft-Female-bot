@echo off
if exist "%~dp0gradle\wrapper\gradle-wrapper.jar" (
  java -classpath "%~dp0gradle\wrapper\gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain %*
  exit /b %ERRORLEVEL%
)
echo Tip: gradle-wrapper.jar is binary and not bundled by the web exporter.
echo Run "gradle wrapper" once locally, open in IntelliJ IDEA, or use GitHub Actions (.github/workflows/build.yml).
exit /b 1
