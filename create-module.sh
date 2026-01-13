#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' 
BOLD='\033[1m'

clear

# Banner
echo -e "${CYAN}${BOLD}"
echo "╔════════════════════════════════════════╗"
echo "║    Elysia Module Generator             ║"
echo "║        Clean Architecture              ║"
echo "╚════════════════════════════════════════╝"
echo -e "${NC}"

MODULES_DIR="src/modules"

# Verifica se está na raiz do projeto
if [ ! -f "package.json" ]; then
  echo -e "${RED}Execute este script da raiz do projeto${NC}"
  exit 1
fi

# Cria src/modules se não existir
if [ ! -d "$MODULES_DIR" ]; then
  echo -e "${YELLOW} Diretório src/modules não existe. Criando...${NC}"
  mkdir -p "$MODULES_DIR"
fi

# Lista módulos existentes
if [ -d "$MODULES_DIR" ] && [ "$(ls -A $MODULES_DIR 2>/dev/null)" ]; then
  echo -e "${BOLD}Módulos existentes:${NC}"
  ls -d $MODULES_DIR/*/ 2>/dev/null | xargs -n 1 basename | while read module; do
    echo -e "   ${PURPLE}•${NC} $module"
  done
  echo ""
fi

# Pergunta nome do módulo
echo -e "${BOLD}Digite o nome do módulo (plural, ex: users):${NC} "
read -r MODULE_PLURAL

if [ -z "$MODULE_PLURAL" ]; then
  echo -e "${RED} Nome do módulo não pode ser vazio${NC}"
  exit 1
fi

# Converte plural para singular
if [[ $MODULE_PLURAL == *ies ]]; then
  MODULE_SINGULAR="${MODULE_PLURAL%ies}y"
elif [[ $MODULE_PLURAL == *s ]]; then
  MODULE_SINGULAR="${MODULE_PLURAL%s}"
else
  MODULE_SINGULAR=$MODULE_PLURAL
fi

BASE_DIR="$MODULES_DIR/$MODULE_PLURAL"

# Verifica se módulo já existe
if [ -d "$BASE_DIR" ]; then
  echo -e "${RED}Módulo '$MODULE_PLURAL' já existe${NC}"
  exit 1
fi

echo ""
echo -e "${CYAN}Criando módulo:${NC} ${BOLD}$MODULE_PLURAL${NC} ${CYAN}→${NC} ${MODULE_SINGULAR}"
echo -e "${CYAN}Local:${NC} $BASE_DIR"
echo ""

# Cria estrutura de diretórios
mkdir -p "$BASE_DIR"/{domain/entities,domain/exceptions,domain/events}
mkdir -p "$BASE_DIR"/application/{use-cases,dtos,ports,validators}
mkdir -p "$BASE_DIR"/infrastructure/{http/controllers,http/routes,persistence}

# Domain Layer
touch "$BASE_DIR/domain/entities/${MODULE_SINGULAR}.entity.ts"
touch "$BASE_DIR/domain/exceptions/${MODULE_SINGULAR}.exception.ts"
touch "$BASE_DIR/domain/events/${MODULE_SINGULAR}.event.ts"

# Application Layer - DTOs
touch "$BASE_DIR/application/dtos/create-${MODULE_SINGULAR}.dto.ts"
touch "$BASE_DIR/application/dtos/update-${MODULE_SINGULAR}.dto.ts"
touch "$BASE_DIR/application/dtos/${MODULE_SINGULAR}.response.dto.ts"

# Application Layer - Ports
touch "$BASE_DIR/application/ports/${MODULE_SINGULAR}.repository.port.ts"

# Application Layer - Validators
touch "$BASE_DIR/application/validators/create-${MODULE_SINGULAR}.validator.ts"
touch "$BASE_DIR/application/validators/update-${MODULE_SINGULAR}.validator.ts"

# Application Layer - Use Cases
touch "$BASE_DIR/application/use-cases/create-${MODULE_SINGULAR}.use-case.ts"
touch "$BASE_DIR/application/use-cases/find-all-${MODULE_PLURAL}.use-case.ts"
touch "$BASE_DIR/application/use-cases/find-${MODULE_SINGULAR}-by-id.use-case.ts"
touch "$BASE_DIR/application/use-cases/update-${MODULE_SINGULAR}.use-case.ts"
touch "$BASE_DIR/application/use-cases/delete-${MODULE_SINGULAR}.use-case.ts"

# Infrastructure Layer
touch "$BASE_DIR/infrastructure/persistence/${MODULE_SINGULAR}.repository.ts"
touch "$BASE_DIR/infrastructure/http/controllers/${MODULE_SINGULAR}.controller.ts"
touch "$BASE_DIR/infrastructure/http/routes/${MODULE_SINGULAR}.routes.ts"

# Module index
touch "$BASE_DIR/index.ts"

echo -e "${GREEN}${BOLD}✓ Módulo criado com sucesso!${NC}\n"

echo -e "${BOLD}Estrutura gerada:${NC}\n"
tree "$BASE_DIR" -L 4 2>/dev/null || find "$BASE_DIR" -type f | sed 's|[^/]*/| |g'

echo ""
echo -e "${CYAN}${BOLD}Próximos passos:${NC}"
echo -e "   ${PURPLE}1.${NC} cd $MODULES_DIR/$MODULE_PLURAL"
echo -e "   ${PURPLE}2.${NC} Implementar entidade em ${BOLD}domain/entities/${MODULE_SINGULAR}.entity.ts${NC}"
echo -e "   ${PURPLE}3.${NC} Definir DTOs em ${BOLD}application/dtos/${NC}"
echo -e "   ${PURPLE}4.${NC} Criar use cases em ${BOLD}application/use-cases/${NC}"
echo -e "   ${PURPLE}5.${NC} Implementar repository em ${BOLD}infrastructure/persistence/${NC}"
echo -e "   ${PURPLE}6.${NC} Criar controller em ${BOLD}infrastructure/http/controllers/${NC}"
echo -e "   ${PURPLE}7.${NC} Definir rotas em ${BOLD}infrastructure/http/routes/${NC}"
echo ""