-- Codes promo (la même page existe dans la boutique).
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local CodesPage = require(Lib.CodesPage)

return {
	id = "Codes",
	title = "Codes",
	icon = "ticket",
	color = Ui.Theme.gold,
	build = function(body)
		return CodesPage(Ui.frame(body, { Size = UDim2.fromOffset(960, 458), Position = UDim2.fromOffset(0, 30) }))
	end,
}
