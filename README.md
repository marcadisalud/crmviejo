# Marcadi CRM Next

Versión local y paralela del CRM Marcadi. Abre `http://127.0.0.1:3000` después de ejecutar `iniciar.ps1` desde PowerShell. MariaDB de XAMPP debe estar iniciado.

Usa la base `crm_marcadi` importada en XAMPP. La configuración de conexión está en `.env.local`.

Esta primera versión incluye inicio, búsqueda y fichas de contactos, clientes, franquicias y tickets. Permite editar nombre, correo, teléfono y observaciones de registros existentes. El acceso está limitado a cuentas activas marcadas como administrador raíz en el CRM original.

La sección **CRM completo** muestra los módulos que el CRM PHP asigna al usuario. Cada módulo se abre dentro de la aplicación para conservar sus formularios, acciones y pantallas mientras se modernizan. El acceso al módulo PHP requiere iniciar sesión también en el CRM anterior la primera vez.

La aplicación comparte los datos con el CRM PHP. Los cambios guardados aquí también aparecerán allí.

## Preparación para Amplify

La configuración de despliegue está en `amplify.jsonc`. El proyecto se debe conectar a Amplify tomando `crm-next` como raíz de la aplicación o publicándolo en un repositorio propio. Las variables necesarias están enumeradas en `.env.example`. Registra `DB_PASSWORD`, `SESSION_SECRET` y `CRM_SYSTEM_KEY` como secretos del entorno. `SESSION_SECRET` debe tener al menos 32 caracteres aleatorios. `APP_URL` debe ser la URL HTTPS final.

La base de XAMPP solo responde en este equipo. Antes de publicar, importa `crm_marcadi.sql` en una MariaDB accesible desde el entorno de Amplify y configura `DB_HOST`, `DB_PORT`, `DB_USER` y `DB_NAME`. Si la base queda en una VPC privada, conecta el entorno de Amplify a esa VPC. Para usar TLS, proporciona el certificado de la CA en `DB_SSL_CA` con los saltos de línea escritos como `\n`.

`LEGACY_CRM_URL` es opcional. Si se configura, debe apuntar a una instalación PHP accesible por HTTPS desde los navegadores de los usuarios. En Amplify, deja `LEGACY_CRM_EMBED=false` para abrir los módulos PHP en otra pestaña. Sin esa instalación, la sección CRM completo avisará que los módulos antiguos aún no están disponibles. La sustitución de esos módulos por pantallas Next sigue siendo trabajo de migración.
