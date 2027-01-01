-- SHA-256 en Luau pur : sert à signer les codes promo pour qu'ils soient impossibles à deviner.
local band, bxor, bnot, rrotate, rshift = bit32.band, bit32.bxor, bit32.bnot, bit32.rrotate, bit32.rshift

local K = {}
local H0 = {}
do
	-- Constantes officielles : parties décimales des racines des premiers nombres premiers.
	local candidate = 2
	while #K < 64 do
		local prime = true
		for d = 2, math.floor(math.sqrt(candidate)) do
			if candidate % d == 0 then
				prime = false
				break
			end
		end
		if prime then
			if #H0 < 8 then
				table.insert(H0, math.floor(math.sqrt(candidate) % 1 * 2 ^ 32))
			end
			local root = candidate ^ (1 / 3)
			root -= (root ^ 3 - candidate) / (3 * root ^ 2)
			table.insert(K, math.floor(root % 1 * 2 ^ 32))
		end
		candidate += 1
	end
end

-- Renvoie les huit mots de 32 bits de l'empreinte.
return function(message)
	local length = #message
	message ..= "\128" .. string.rep("\0", (55 - length) % 64) .. string.pack(">I4I4", math.floor(length * 8 / 2 ^ 32), length * 8 % 2 ^ 32)
	local h = table.clone(H0)
	local w = table.create(64)
	for chunk = 1, #message, 64 do
		for i = 1, 16 do
			w[i] = string.unpack(">I4", message, chunk + (i - 1) * 4)
		end
		for i = 17, 64 do
			local x, y = w[i - 15], w[i - 2]
			local s0 = bxor(rrotate(x, 7), rrotate(x, 18), rshift(x, 3))
			local s1 = bxor(rrotate(y, 17), rrotate(y, 19), rshift(y, 10))
			w[i] = (w[i - 16] + s0 + w[i - 7] + s1) % 2 ^ 32
		end
		local a, b, c, d, e, f, g, hh = table.unpack(h)
		for i = 1, 64 do
			local s1 = bxor(rrotate(e, 6), rrotate(e, 11), rrotate(e, 25))
			local t1 = hh + s1 + bxor(band(e, f), band(bnot(e), g)) + K[i] + w[i]
			local s0 = bxor(rrotate(a, 2), rrotate(a, 13), rrotate(a, 22))
			local t2 = s0 + bxor(band(a, b), band(a, c), band(b, c))
			hh, g, f, e, d, c, b, a = g, f, e, (d + t1) % 2 ^ 32, c, b, a, (t1 + t2) % 2 ^ 32
		end
		for i, value in ipairs({ a, b, c, d, e, f, g, hh }) do
			h[i] = (h[i] + value) % 2 ^ 32
		end
	end
	return h
end
