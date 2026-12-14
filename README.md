# AI-driven game server with dynamic events
WebSocket arena (20x20). Every ~20s an "AI director" (Claude) reads the world state and invents an event
(weather, monsters, loot, healing). The model can only pick whitelisted effects with clamped parameters.

    npm install && npm start          # fallback director
    ANTHROPIC_API_KEY=... npm start   # Claude director (DIRECTOR_MODEL to override)
    npm test

Protocol (JSON): client sends {type:"join",name} and {type:"move",dx,dy};
server sends {type:"welcome",id}, {type:"state",state}, {type:"event",event}.
