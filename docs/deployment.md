# Deployment to Azure

The API runs as a container on Azure App Service for Linux. The database is Azure Database for PostgreSQL (Flexible Server). The web app is a static build on Azure Static Web Apps. All resources go in one resource group, in EU regions, so they can be deleted together.

> Status: **not deployed yet**. The main options were checked against the Azure CLI 2.93.0 help on 2026-11-29, but no resources have been created. Update this guide with the real URLs and any changes when you deploy.

Run every step in the **same terminal window**, from the project root, because the steps share variables. The commands contain no `#` comments, because zsh (the Mac default) doesn't accept them when you paste commands.

## 0. Sign in and check the subscription (creates nothing)

```bash
az login
az account show --query "{name:name, state:state}" -o table
```

If the wrong subscription is selected, run `az account set --subscription "<name>"`.

Student subscriptions may only allow certain regions, and the list can differ between accounts. Look for a policy such as "Allowed resource deployment regions":

```bash
az policy assignment list --disable-scope-strict-match --query "[].{name:displayName, parameters:parameters}" -o json
```

Choose an allowed EU region, then check that it offers the `Standard_B1ms` database size:

```bash
LOCATION="<allowed EU region>"
az postgres flexible-server list-skus -l "$LOCATION" -o table
```

Set the names once. The registry, database server and API names must be globally unique:

```bash
SUFFIX=$(openssl rand -hex 3)
RG=wakebuddy-rg
ACR=wakebuddyacr$SUFFIX
PLAN=wakebuddy-plan
APP=wakebuddy-api-$SUFFIX
PG=wakebuddy-pg-$SUFFIX
SWA=wakebuddy-web-$SUFFIX
echo "$LOCATION $RG $ACR $PLAN $APP $PG $SWA"
```

Save the printed names (they aren't secret) in case the terminal closes.

Check current prices in the Azure pricing calculator and your remaining credit before continuing. **The registry, database and App Service plan use credit from the moment they are created.**

## 1. Resource group and container registry

```bash
az provider register --namespace Microsoft.ContainerRegistry --wait
az provider register --namespace Microsoft.DBforPostgreSQL --wait
az provider register --namespace Microsoft.Web --wait
az group create -n "$RG" -l "$LOCATION"
az acr create -g "$RG" -n "$ACR" -l "$LOCATION" --sku Basic
```

## 2. Database

The password is generated, kept in this terminal and not printed. `Aa1` is added so it always meets the complexity rules. If it's lost, reset it with `az postgres flexible-server update` and update `DATABASE_URL` to match.

```bash
PGPASS="$(openssl rand -hex 24)Aa1"
az postgres flexible-server create -g "$RG" -n "$PG" -l "$LOCATION" \
  --admin-user wakebuddy --admin-password "$PGPASS" \
  --tier Burstable --sku-name Standard_B1ms --storage-size 32 --version 16 \
  --public-access 0.0.0.0 -o none
az postgres flexible-server db create -g "$RG" -s "$PG" -n wakebuddy
```

## 3. Build and push the API image

Build the image with Docker rather than `az acr build`. Users report that student and free-credit subscriptions block `az acr build` with the error `TasksOperationsNotAllowed`. `--platform linux/amd64` is needed because Macs with Apple chips build arm64 images by default, and this App Service setup needs amd64.

```bash
TAG=$(git rev-parse --short HEAD)
IMAGE="$ACR.azurecr.io/wakebuddy-api:$TAG"
az acr login -n "$ACR"
docker buildx build --platform linux/amd64 --provenance=false -t "$IMAGE" --push src/api
```

The tag is the current commit, so commit any API changes before building.

## 4. App Service

The app uses its own managed identity to download the image, so no registry password is stored.

```bash
az appservice plan create -g "$RG" -n "$PLAN" -l "$LOCATION" --is-linux --sku B1
az webapp create -g "$RG" -p "$PLAN" -n "$APP" \
  --container-image-name "$IMAGE" \
  --assign-identity '[system]' --acr-use-identity --acr-identity '[system]' \
  --https-only true
PRINCIPAL=$(az webapp identity show -g "$RG" -n "$APP" --query principalId -o tsv)
ACR_ID=$(az acr show -n "$ACR" --query id -o tsv)
az role assignment create --assignee-object-id "$PRINCIPAL" \
  --assignee-principal-type ServicePrincipal --role AcrPull --scope "$ACR_ID"
```

## 5. Web address and API settings

Create the empty web app first, because the API needs its address for `CORS_ORIGINS`. Static Web Apps is available in fewer regions, so it may need a different one. That region must also be allowed by your subscription.

```bash
SWA_LOCATION="<allowed region that supports Static Web Apps>"
az staticwebapp create -g "$RG" -n "$SWA" -l "$SWA_LOCATION" --sku Free
WEB_HOST=$(az staticwebapp show -g "$RG" -n "$SWA" --query defaultHostname -o tsv)
```

Choose the admin login. Use a new password of 12 to 72 characters. It isn't shown as you type or saved in the terminal history. Run these two lines one at a time, because each waits for your input:

```bash
read "ADMIN_EMAIL?Admin email: "
```

```bash
read -s "ADMIN_PASSWORD?Admin password: "
```

Secrets are stored in the App Service settings, never in the repo. `-o none` keeps them out of the command output.

```bash
az webapp config appsettings set -g "$RG" -n "$APP" -o none --settings \
  NODE_ENV=production \
  WEBSITES_PORT=8080 \
  DATABASE_URL="postgresql://wakebuddy:$PGPASS@$PG.postgres.database.azure.com:5432/wakebuddy?sslmode=require" \
  JWT_SECRET="$(openssl rand -hex 32)" \
  CORS_ORIGINS="https://$WEB_HOST" \
  ADMIN_EMAIL="$ADMIN_EMAIL" \
  ADMIN_PASSWORD="$ADMIN_PASSWORD"
az webapp config set -g "$RG" -n "$APP" -o none --generic-configurations '{"healthCheckPath": "/health"}'
az webapp restart -g "$RG" -n "$APP"
unset ADMIN_PASSWORD
```

When the container starts, it applies the migrations and seeds the default missions and the admin. The first start can take a few minutes. `/health` only shows that the API is running, so also log in as the admin to check the database:

```bash
curl -fsS "https://$APP.azurewebsites.net/health"
```

If it doesn't start, turn on container logging and read the logs. Press Ctrl+C to stop:

```bash
az webapp log config -g "$RG" -n "$APP" --docker-container-logging filesystem -o none
az webapp log tail -g "$RG" -n "$APP"
```

After the first admin login works, remove the admin password from the settings. The account stays in the database. This restarts the API:

```bash
az webapp config appsettings delete -g "$RG" -n "$APP" --setting-names ADMIN_PASSWORD -o none
```

## 6. Deploy the web app

```bash
(cd src/web && npm ci && VITE_API_URL="https://$APP.azurewebsites.net" npm run build)
export SWA_CLI_DEPLOYMENT_TOKEN=$(az staticwebapp secrets list -g "$RG" -n "$SWA" --query properties.apiKey -o tsv)
npx --yes @azure/static-web-apps-cli deploy src/web/dist --env production
unset SWA_CLI_DEPLOYMENT_TOKEN
echo "https://$WEB_HOST"
```

Open the printed address and check that you can:
1. Log in as the admin and see the missions.
2. Create an alarm.
3. Invite a second test account as a buddy, and accept the invite from that account.

Then add the API and web addresses to the README.

## 7. Continuous delivery

`.github/workflows/deploy.yml` builds the API image on GitHub, pushes it to the registry and updates the App Service. It doesn't deploy the web app. It has to be started by hand until the secrets below exist and one run has succeeded. After that, change its trigger to pushes on `main`. GitHub only shows the "Run workflow" button once the file is on `main`.

It needs these repository secrets: `AZURE_CREDENTIALS`, `ACR_NAME`, `AZURE_RG` and `AZURE_WEBAPP`.

`AZURE_CREDENTIALS` is a long-lived password that can change everything in the resource group. Create it only when you're ready to set up automatic deployment. This command sends it straight to GitHub without showing it:

```bash
RG_ID=$(az group show -n "$RG" --query id -o tsv)
az ad sp create-for-rbac --name wakebuddy-deploy --role Contributor --scopes "$RG_ID" --json-auth | gh secret set AZURE_CREDENTIALS --repo is-fri-2026/project-wakebuddy
```

A university account may not be allowed to create this login. If so, deploy by hand for the midterm and ask the professor how to set up automatic deployment.

The workflow's health check can be answered by the old version while the new one is still starting. After each deployment, check that the new version is the one running.

## Cost control

- **Stopping the API with `az webapp stop` doesn't stop the charges.** The B1 plan costs money until it is deleted or moved to the free tier, which may not support this container setup.
- You can stop the database between demos, but its storage still costs money, and Azure starts it again automatically after 7 days:

```bash
az postgres flexible-server stop -g "$RG" -n "$PG"
```

- The registry costs money until it is deleted.
- Check your remaining credit often, and set up a budget alert in the Azure portal. An alert doesn't stop spending.
- After grading, `az group delete -n wakebuddy-rg` permanently deletes everything in the group, including the database. This can't be undone.

## Known limits

- `--public-access 0.0.0.0` lets services hosted in Azure connect to the database, **including ones that belong to other Azure customers**. The database is protected by its password and TLS. A real launch needs private networking.
- The API connects to the database with its administrator account. A real launch needs a separate account with fewer permissions.
- Student credit isn't suitable for hosting a live business.
