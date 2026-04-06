const config = require('./config.json');
const { 
    Client, 
    GatewayIntentBits, 
    PermissionsBitField, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle 
} = require('discord.js');

const fs = require('fs');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// ===== DATA =====
const levelsFile = './data/levels.json';
let levels = {};
const giveaways = new Map();

if (fs.existsSync(levelsFile)) {
    levels = JSON.parse(fs.readFileSync(levelsFile));
}

// ===== READY =====
client.once('ready', () => {
    console.log(`🔥 Bot pornit ca ${client.user.tag}`);
});

// ===== INTERACTIONS =====
client.on('interactionCreate', async interaction => {
    if (!interaction.isButton()) return;

    const staffRole = interaction.guild.roles.cache.find(r => r.name === 'Staff');

    // ===== OPEN TICKET =====
if (interaction.customId === 'open_ticket') {
    const staffRole = interaction.guild.roles.cache.find(r => r.name === 'Staff');

    const existing = interaction.guild.channels.cache.find(c => 
        c.name === `ticket-${interaction.user.id}`
    );

    if (existing) {
        return interaction.reply({ content: '❌ Ai deja ticket!', ephemeral: true });
    }

    const channel = await interaction.guild.channels.create({
        name: `ticket-${interaction.user.username}`,
        type: 0,
        permissionOverwrites: [
            { id: interaction.guild.id, deny: ['ViewChannel'] },
            { id: interaction.user.id, allow: ['ViewChannel', 'SendMessages'] },
            { id: staffRole.id, allow: ['ViewChannel', 'SendMessages'] }
        ]
    });

    const embed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('🎟️ Ticket creat')
        .setDescription('Staff-ul te va ajuta!\n🔒 Apasă pentru a închide.')
        .setThumbnail(interaction.user.displayAvatarURL())
        .setTimestamp();

    const closeBtn = new ButtonBuilder()
        .setCustomId('close_ticket')
        .setLabel('🔒 Close')
        .setStyle(ButtonStyle.Danger);

    await channel.send({
        content: `<@${interaction.user.id}> | <@&${staffRole.id}>`,
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(closeBtn)]
    });

    interaction.reply({ content: `✅ Ticket: ${channel}`, ephemeral: true });
}

// CLOSE TICKET
if (interaction.customId === 'close_ticket') {

    // verifică dacă e staff
    if (!interaction.member.roles.cache.some(r => r.name === 'Staff')) {
        return interaction.reply({ 
            content: '❌ Doar Staff poate închide ticket-ul!', 
            ephemeral: true 
        });
    }

    await interaction.reply({ content: '🔒 Ticket-ul se închide...', ephemeral: true });

    setTimeout(() => {
        interaction.channel.delete().catch(() => {});
    }, 2000);
}

    // ===== GIVEAWAY JOIN =====
    if (interaction.customId === 'giveaway_join') {
        const data = giveaways.get(interaction.message.id);

        if (!data) return interaction.reply({ content: '❌ Giveaway invalid!', ephemeral: true });

        if (data.participants.has(interaction.user.id)) {
            return interaction.reply({ content: '❌ Ai participat deja!', ephemeral: true });
        }

        data.participants.add(interaction.user.id);

        return interaction.reply({ content: '✅ Ai intrat în giveaway!', ephemeral: true });
    }
});

// ===== MESSAGE =====
client.on('messageCreate', async message => {
    if (message.author.bot) return;

    const args = message.content.split(' ');
    const cmd = args[0].toLowerCase();

    const logChannel = message.guild.channels.cache.find(c => c.name === 'logs');

    // ===== XP =====
    if (!levels[message.author.id]) {
        levels[message.author.id] = { xp: 0, level: 1, warns: 0 };
    }

    levels[message.author.id].xp += Math.floor(Math.random() * 10) + 5;

    if (levels[message.author.id].xp >= levels[message.author.id].level * 100) {
        levels[message.author.id].level++;
        levels[message.author.id].xp = 0;

        const embed = new EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle('🎉 LEVEL UP')
            .setDescription(`${message.author} a ajuns la level **${levels[message.author.id].level}**`)
            .setTimestamp();

        message.channel.send({ embeds: [embed] });
    }

    fs.writeFileSync(levelsFile, JSON.stringify(levels, null, 2));

    // ================= HELP =================
    if (message.content === '!help') {
        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('📜 Comenzi Bot')
            .addFields(
                { name: '🔨 Moderare', value: '`!ban` `!kick` `!mute` `!server` ` `!warn` `!clear`', inline: false },
                { name: '📊 Info', value: '`!server` `!level`', inline: false },
                { name: '📝 Utilitare', value: '`!text`', inline: false }
            )
            .setFooter({ text: 'Bot PRO 😎' });

        return message.channel.send({ embeds: [embed] });
    }


    // ================= TEXT PRO =================
    if (message.content.startsWith('!text')) {
        const args = message.content.slice(6).trim();
        if (!args) return;

        const parts = args.split('|');

        const title = parts[0]?.trim();
        const content = parts[1]?.trim();
        const image = parts[2]?.trim();
        const buttonLink = parts[3]?.trim();

        if (!title || !content) {
            return message.reply('❌ Folosește: !text titlu | mesaj | imagine | link');
        }

        await message.delete().catch(() => {});

        const colors = [0x5865F2, 0x57F287, 0xFEE75C, 0xED4245, 0x2f3136];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];

        const embed = new EmbedBuilder()
            .setColor(randomColor)
            .setAuthor({ name: title, iconURL: message.guild.iconURL() })
            .setDescription(content)
            .setThumbnail(message.guild.iconURL())
            .setFooter({ text: `${message.author.username}` })
            .setTimestamp();

        if (image && image.startsWith('http')) embed.setImage(image);

        let row = null;

        if (buttonLink && buttonLink.startsWith('http')) {
            row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel('🌐 Link')
                    .setStyle(ButtonStyle.Link)
                    .setURL(buttonLink)
            );
        }

        return message.channel.send({
            embeds: [embed],
            components: row ? [row] : []
        });
    }

    // ================= SERVER =================
    if (message.content === '!server') {

    const owner = await message.guild.fetchOwner();

    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle(message.guild.name)
        .setThumbnail(message.guild.iconURL({ dynamic: true }))
        .addFields(
            {
                name: '🆔 Server ID',
                value: `${message.guild.id}`,
                inline: true
            },
            {
                name: '📅 Created On',
                value: `<t:${Math.floor(message.guild.createdTimestamp / 1000)}:R>`,
                inline: true
            },
            {
                name: '👑 Owned by',
                value: `${owner.user.tag}`,
                inline: true
            },
            {
                name: '👥 Members',
                value: `${message.guild.memberCount}`,
                inline: true
            },
            {
                name: '💬 Channels',
                value: `${message.guild.channels.cache.size}`,
                inline: true
            },
            {
                name: '🔐 Verification',
                value: `${message.guild.verificationLevel}`,
                inline: true
            },
            {
                name: '🎭 Roles',
                value: `${message.guild.roles.cache.size}`,
                inline: true
            },
            {
                name: '🚀 Boosts',
                value: `${message.guild.premiumSubscriptionCount}`,
                inline: true
            }
        )
        .setImage(message.guild.bannerURL({ size: 1024 })) // banner mare ca în poză
        .setFooter({ text: `Server Info • ${new Date().toLocaleDateString()}` });

    message.channel.send({ embeds: [embed] });
}

    // ===== CLEAR =====
    if (cmd === '!clear') {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return;

        const amount = parseInt(args[1]);
        if (!amount) return;

        await message.channel.bulkDelete(amount, true);

        const embed = new EmbedBuilder()
            .setColor(0x00bfff)
            .setTitle('🧹 CLEAR')
            .setDescription(`🗑️ ${amount} mesaje șterse`)
            .setFooter({ text: `De ${message.author.tag}` })
            .setTimestamp();

        message.channel.send({ embeds: [embed] }).then(m => setTimeout(() => m.delete(), 3000));
        if (logChannel) logChannel.send({ embeds: [embed] });
    }

    // ===== WARN =====
    if (cmd === '!warn') {
        const user = message.mentions.members.first();
        if (!user) return;

        if (!levels[user.id]) levels[user.id] = { xp: 0, level: 1, warns: 0 };

        levels[user.id].warns++;

        const embed = new EmbedBuilder()
            .setColor(0xffa500)
            .setTitle('⚠️ WARN')
            .setDescription(`${user} a primit warn`)
            .addFields(
                { name: '📊 Total', value: `${levels[user.id].warns}`, inline: true },
                { name: '👮 Moderator', value: `${message.author}`, inline: true }
            )
            .setTimestamp();

        message.channel.send({ embeds: [embed] });
        if (logChannel) logChannel.send({ embeds: [embed] });
    }

    // ===== WARNS =====
    if (cmd === '!warns') {
        const user = message.mentions.members.first();
        if (!user) return;

        const warns = levels[user.id]?.warns || 0;

        message.channel.send({
            embeds: [new EmbedBuilder()
                .setColor(0xffcc00)
                .setTitle('📊 WARNS')
                .setDescription(`${user} are **${warns}** warn-uri`)
            ]
        });
    }

    // ===== UNWARN =====
    if (cmd === '!unwarn') {
        const user = message.mentions.members.first();
        if (!user) return;

        if (!levels[user.id] || levels[user.id].warns <= 0) return;

        levels[user.id].warns--;

        message.channel.send(`❌ Warn scos de la ${user}`);
    }

    // ===== MUTE =====
    if (cmd === '!mute') {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) return;

        const user = message.mentions.members.first();
        const time = parseInt(args[2]);

        if (!user || !time) return;

        await user.timeout(time * 60000);

        const embed = new EmbedBuilder()
            .setColor(0xffcc00)
            .setTitle('🔇 MUTE')
            .setDescription(`${user} muted ${time} minute`)
            .setTimestamp();

        message.channel.send({ embeds: [embed] });
        if (logChannel) logChannel.send({ embeds: [embed] });
    }

    // ===== BAN =====
    if (cmd === '!ban') {
        const user = message.mentions.members.first();
        if (!user) return;

        await user.ban();

        const embed = new EmbedBuilder()
            .setColor(0x990000)
            .setTitle('🔨 BAN')
            .setDescription(`${user.user.tag} a fost banat`);

        message.channel.send({ embeds: [embed] });
        if (logChannel) logChannel.send({ embeds: [embed] });
    }

    // ===== KICK =====
    if (cmd === '!kick') {
        const user = message.mentions.members.first();
        if (!user) return;

        await user.kick();

        const embed = new EmbedBuilder()
            .setColor(0xff4d4d)
            .setTitle('🥾 KICK')
            .setDescription(`${user.user.tag} a fost dat afară`);

        message.channel.send({ embeds: [embed] });
    }

    if (cmd === '!ticket') {
    if (!message.member.roles.cache.some(r => r.name === 'Staff')) {
        return message.reply('❌ Doar staff poate folosi!');
    }

    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setTitle('🎟️ Create Ticket')
        .setDescription('Alege categoria dorită')
        .setImage('https://cdn.discordapp.com/attachments/1468389633774850181/1472299821606895790/banner.png?ex=69d4a54f&is=69d353cf&hm=e03525b2b94f6977a5788326681c1571a7a2eaf4ca10c9cc432eb39a32a15e78&') // poti schimba poza
        .setTimestamp();

    const btn = new ButtonBuilder()
        .setCustomId('open_ticket')
        .setLabel('📩 Deschide Ticket')
        .setStyle(ButtonStyle.Primary);

    message.channel.send({
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(btn)]
    });
}

    // ===== GIVEAWAY =====
    if (cmd === '!giveaway') {
        const time = parseInt(args[1]) * 60000;
        const winners = parseInt(args[2]);
        const prize = args.slice(3).join(' ');

        const embed = new EmbedBuilder()
            .setColor(0xF1C40F)
            .setTitle('🎉 GIVEAWAY')
            .setDescription(`🏆 ${prize}\n👑 ${winners} câștigători`);

        const btn = new ButtonBuilder()
            .setCustomId('giveaway_join')
            .setLabel('🎉 Participă')
            .setStyle(ButtonStyle.Primary);

        const msg = await message.channel.send({
            embeds: [embed],
            components: [new ActionRowBuilder().addComponents(btn)]
        });

        const participants = new Set();
        giveaways.set(msg.id, { participants, winners });

        setTimeout(() => {
            let win = Array.from(participants)
                .sort(() => 0.5 - Math.random())
                .slice(0, winners);

            message.channel.send(`🎉 ${win.map(id => `<@${id}>`).join(', ')}`);
        }, time);
    }

    // ===== REROLL =====
    if (cmd === '!reroll') {
        const id = args[1];
        const data = giveaways.get(id);
        if (!data) return;

        let win = Array.from(data.participants)
            .sort(() => 0.5 - Math.random())
            .slice(0, data.winners);

        message.channel.send(`🔄 ${win.map(id => `<@${id}>`).join(', ')}`);
    }
});

client.login(config.token);