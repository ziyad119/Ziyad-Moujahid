-- Affichage abrégé des grands nombres : 1.25K, 3.4M, 12B, 5T, 1Qa...
local NumberFormat = {}

local suffixes = { "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "UDc", "DDc", "TDc", "QaDc", "QiDc", "SxDc", "SpDc", "OcDc", "NoDc" }

function NumberFormat.short(value)
	if type(value) ~= "number" or value ~= value then
		return "0"
	end
	if value < 0 then
		return "-" .. NumberFormat.short(-value)
	end
	if value < 1000 then
		if value < 10 and value % 1 > 0.049 then
			return string.format("%.1f", value)
		end
		return tostring(math.floor(value))
	end
	local group = math.min(math.floor(math.log10(value) / 3 + 1e-12), #suffixes - 1)
	local scaled = value / 1000 ^ group
	if scaled >= 1000 and group < #suffixes - 1 then
		group += 1
		scaled = value / 1000 ^ group
	end
	if scaled >= 1e6 then
		return string.format("%.2e", value)
	end
	-- On tronque au lieu d'arrondir, pour ne jamais afficher plus que ce que le joueur possède.
	local decimals = if scaled < 10 then 2 elseif scaled < 100 then 1 else 0
	local factor = 10 ^ decimals
	local text = string.format("%." .. decimals .. "f", math.floor(scaled * factor + 1e-6) / factor)
	if decimals > 0 then
		text = text:gsub("0+$", ""):gsub("%.$", "")
	end
	return text .. suffixes[group + 1]
end

function NumberFormat.money(value)
	return "$" .. NumberFormat.short(value)
end

-- Pourcentage lisible, même très petit.
function NumberFormat.percent(value)
	if value >= 10 then
		return string.format("%.1f %%", value)
	elseif value >= 0.1 then
		return string.format("%.2f %%", value)
	end
	return string.format("%.3f %%", value)
end

function NumberFormat.time(seconds)
	seconds = math.max(0, math.ceil(seconds))
	local hours = math.floor(seconds / 3600)
	local minutes = math.floor(seconds % 3600 / 60)
	if hours > 0 then
		return string.format("%d h %02d", hours, minutes)
	elseif minutes > 0 then
		return string.format("%d min %02d", minutes, seconds % 60)
	end
	return string.format("%d s", seconds)
end

return NumberFormat
