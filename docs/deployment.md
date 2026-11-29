# Deployment to Azure

The API runs as a container on Azure App Service for Linux. The database is Azure Database for PostgreSQL (Flexible Server). The web app is a static build on Azure Static Web Apps. All resources go in one EU resource group so they can be deleted together.

> Status: this runbook is written but **not yet run**. Update it with the real URLs and anything that differed when you deploy.

## 0. One-time setup

```bash
brew install azure-cli
az login
az account set --subscription "<your Azure for Students subscription>"
```

Pick names once and reuse them (the registry and web app names must be globally unique):

```bash
RG=wakebuddy-rg
LOCATION=westeurope
ACR=wakebuddyacr$RANDOM          # lowercase letters and digits only
PLAN=wakebuddy-plan
APP=wakebuddy-api-$RANDOM
PG=wakebuddy-pg-$RANDOM
```

## 1. Resource group and container registry

```bash
az group create -n $RG -l $LOCATION
az acr create -g $RG -n $ACR --sku Basic
```

## 2. Database (smallest tier, to protect the student credit)

```bash
PGPASS=$(openssl rand -base64 24 | tr -d '/+=')   # keep this value; it is shown only here
az postgres flexible-server create -g $RG -n $PG -l $LOCATION \
  --admin-user wakebuddy --admin-password "$PGPASS" \
  --tier Burstable --sku-name Standard_B1ms --storage-size 32 --version 16 \
  --public-access 0.0.0.0        # allows Azure services only
az postgres flexible-server db create -g $RG -s $PG -d wakebuddy
```

The connection string for the API (note `sslmode=require`):

```
postgresql://wakebuddy:<PGPASS>@<PG>.postgres.database.azure.com:5432/wakebuddy?sslmode=require
```

## 3. Build and push the API image

```bash
az acr build -r $ACR -t wakebuddy-api:latest src/api
```

## 4. App Service running the image

```bash
az appservice plan create -g $RG -n $PLAN --is-linux --sku B1
az webapp create -g $RG -p $PLAN -n $APP \
  --container-image-name $ACR.azurecr.io/wakebuddy-api:latest \
  --container-registry-url https://$ACR.azurecr.io
az webapp identity assign -g $RG -n $APP
# let the app pull from the registry with its managed identity
PRINCIPAL=$(az webapp identity show -g $RG -n $APP --query principalId -o tsv)
az role assignment create --assignee $PRINCIPAL --role AcrPull \
  --scope $(az acr show -n $ACR --query id -o tsv)
az webapp config set -g $RG -n $APP --generic-configurations '{"acrUseManagedIdentityCreds": true}'
```

## 5. Configuration (secrets live in App Service settings, never in the repo)

```bash
az webapp config appsettings set -g $RG -n $APP --settings \
  NODE_ENV=production \
  WEBSITES_PORT=8080 \
  DATABASE_URL="postgresql://wakebuddy:$PGPASS@$PG.postgres.database.azure.com:5432/wakebuddy?sslmode=require" \
  JWT_SECRET="$(openssl rand -hex 32)" \
  CORS_ORIGINS="https://<your-static-web-app>.azurestaticapps.net" \
  ADMIN_EMAIL="<your admin email>" \
  ADMIN_PASSWORD="<12+ character password>"
az webapp config set -g $RG -n $APP --generic-configurations '{"healthCheckPath": "/health"}'
az webapp restart -g $RG -n $APP
```

On start the container applies migrations and seeds the default missions and the admin (see the Dockerfile `CMD`).

Check it:

```bash
curl https://$APP.azurewebsites.net/health      # {"status":"ok"}
```

## 6. Web app (Azure Static Web Apps)

```bash
cd src/web
VITE_API_URL=https://$APP.azurewebsites.net npm run build
npx @azure/static-web-apps-cli deploy ./dist --env production   # or create the Static Web App in the portal and upload dist/
```

Then set `CORS_ORIGINS` (step 5) to the Static Web App URL and restart the API.

## 7. Continuous delivery

`.github/workflows/deploy.yml` builds the image, pushes it to the registry and restarts the App Service. It runs only when started by hand (Actions tab, "Deploy API", "Run workflow") until the repository secrets below exist. After a first successful run, change its trigger to `push` on `main`.

Repository secrets: `AZURE_CREDENTIALS` (service principal JSON from `az ad sp create-for-rbac --sdk-auth`), `ACR_NAME`, `AZURE_RG`, `AZURE_WEBAPP`.

## Cost control

Stop what you are not demoing:

```bash
az postgres flexible-server stop -g $RG -n $PG
az webapp stop -g $RG -n $APP
```

Delete everything after the course: `az group delete -n $RG`.

## Known limits

- Azure for Students credit is limited and is not a hosting plan for a live business.
- The database allows Azure services only (`--public-access 0.0.0.0`). To connect from your laptop, add a firewall rule for your own IP and remove it afterwards.
