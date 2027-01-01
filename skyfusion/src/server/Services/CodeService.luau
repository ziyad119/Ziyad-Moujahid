-- CodeService : codes promotionnels, une seule utilisation par joueur.
local Codes = require(script.Parent.Parent.ServerConfig.Codes)

local CodeService = {}
local S

local function redeem(player, data, text)
	local code = string.upper((string.gsub(text, "%s", "")))
	local entry = Codes[code]
	if not entry or (entry.expires and os.time() > entry.expires) then
		return false, "Ce code n'existe pas ou a expiré."
	elseif data.codes[code] then
		return false, "Tu as déjà utilisé ce code."
	elseif entry.rebirth and data.rebirths < entry.rebirth then
		return false, "Ce code demande le Rebirth " .. entry.rebirth .. "."
	end
	data.codes[code] = os.time() -- marqué avant la récompense : impossible de le rejouer
	return true, "Code accepté : " .. S.RewardService.grant(player, entry.reward)
end

function CodeService.Init(services)
	S = services
	S.SecurityService.handle("RedeemCode", { rate = 0.5, burst = 3, args = { S.SecurityService.Check.text(30) } }, redeem)
end

return CodeService
