.PHONY: help install dev dev-world2 build preview test clean

help: ## Exibe a lista de comandos disponíveis
	@echo "Comandos disponíveis:"
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

install: ## Instala as dependências na pasta local node_modules
	npm install

dev: ## Inicia o servidor local de desenvolvimento (com hot reload)
	npm run dev

dev-world2: ## Libera o Mundo 2 somente para testes locais, sem salvar o progresso
	VITE_UNLOCK_ALL_WORLDS=true npm run dev

build: ## Compila o TypeScript e gera o pacote estático para publicação na pasta dist/
	npm run build

preview: ## Testa localmente o build gerado na pasta dist/
	npm run preview

test: ## Executa os testes unitários da lógica do jogo (Vitest)
	npm run test

clean: ## Limpa os diretórios gerados (dist e node_modules)
	rm -rf dist node_modules
