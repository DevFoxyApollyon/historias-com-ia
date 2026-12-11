// Vale para os comandos `npx remotion render/still/studio`. GPU pelo ANGLE: ~6x mais rápido que o GL por software
// (medido 11/12/2026 na RX 580) e a imagem sai igual. Não usar "vulkan": escurece e cria faixas no céu.
// Se a GPU der problema num render: --gl=swiftshader na linha de comando.
import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer("angle");
