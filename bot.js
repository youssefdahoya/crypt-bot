const { 
  Client, 
  GatewayIntentBits, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle, 
  SlashCommandBuilder,
  AttachmentBuilder
} = require('discord.js');
const fs = require('fs').promises;
const { env } = require('node:process');

// إنشاء عميل ديسكورد جديد
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ]
});

// ملف الإعدادات
const CONFIG_FILE = './config.json';
let config = {
  encryptionRules: {},
  interfaceConfig: {
    title: '🔐 نظام التشفير المتقدم',
    description: 'اضغط على الزر أدناه لتشفير رسالتك بشكل آمن',
    color: '#FF0000',
    imageURL: null,
    buttonText: 'تشفير رسالة', // إضافة نص الزر
    buttonEmoji: '🔒' // إضافة إيموجي الزر
  }
};

// تحميل الإعدادات
async function loadConfig() {
  try {
    const data = await fs.readFile(CONFIG_FILE, 'utf8');
    config = JSON.parse(data);
    console.log('✅ تم تحميل الإعدادات بنجاح');
  } catch (err) {
    console.log('⚠️ استخدام الإعدادات الافتراضية');
    await saveConfig();
  }
}

// حفظ الإعدادات
async function saveConfig() {
  await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2));
}

// دالة التشفير
function encryptText(text) {
  let result = '';
  for (const char of text) {
    const lowerChar = char.toLowerCase();
    result += config.encryptionRules[lowerChar] || char;
  }
  return result;
}

// عند اكتمال تحميل البوت
client.on('ready', async () => {
  console.log(`✅ ${client.user.tag} يعمل الآن!`);
  await loadConfig();

  // تسجيل الأوامر الشرجية
  try {
    const commands = [
      new SlashCommandBuilder()
        .setName('تشغيل-التشفير')
        .setDescription('إنشاء واجهة تشفير في هذا الروم')
        .toJSON(),
      new SlashCommandBuilder()
        .setName('اضافة-تشفير')
        .setDescription('إضافة حرف جديد لقائمة التشفير')
        .addStringOption(option =>
          option.setName('الحرف')
            .setDescription('الحرف الأصلي الذي تريد تشفيره')
            .setRequired(true))
        .addStringOption(option =>
          option.setName('البديل')
            .setDescription('الحرف المشفر الذي سيظهر')
            .setRequired(true))
        .toJSON(),
      new SlashCommandBuilder()
        .setName('حذف-تشفير')
        .setDescription('حذف حرف من قائمة التشفير')
        .addStringOption(option =>
          option.setName('الحرف')
            .setDescription('الحرف الذي تريد إزالته من التشفير')
            .setRequired(true))
        .toJSON(),
      new SlashCommandBuilder()
        .setName('حذف-جميع-التشفيرات')
        .setDescription('حذف جميع قواعد التشفير الحالية')
        .toJSON(),
      new SlashCommandBuilder()
        .setName('عرض-التشفير')
        .setDescription('عرض جميع قواعد التشفير الحالية')
        .toJSON(),
      new SlashCommandBuilder()
        .setName('تخصيص-واجهة')
        .setDescription('تغيير إعدادات واجهة التشفير')
        .addStringOption(option =>
          option.setName('العنوان')
            .setDescription('عنوان الواجهة'))
        .addStringOption(option =>
          option.setName('الوصف')
            .setDescription('النص الرئيسي للواجهة'))
        .addStringOption(option =>
          option.setName('اللون')
            .setDescription('لون الواجهة (مثل #FF0000)'))
        .addAttachmentOption(option =>
          option.setName('الصورة')
            .setDescription('صورة للواجهة (اختياري)'))
        .toJSON(),
      new SlashCommandBuilder()
        .setName('تخصيص-زر')
        .setDescription('تغيير نص وإيموجي زر التشفير')
        .addStringOption(option =>
          option.setName('النص')
            .setDescription('النص الجديد للزر'))
        .addStringOption(option =>
          option.setName('الايموجي')
            .setDescription('الإيموجي الجديد للزر'))
        .toJSON()
    ];

    await client.application.commands.set(commands);
    console.log('✅ تم تسجيل الأوامر بنجاح');
  } catch (error) {
    console.error('❌ خطأ في تسجيل الأوامر:', error);
  }
});

// معالجة الأوامر الشرجية
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === 'تشغيل-التشفير') {
      await handleSetupCommand(interaction);
    } else if (interaction.commandName === 'اضافة-تشفير') {
      await handleAddEncryption(interaction);
    } else if (interaction.commandName === 'حذف-تشفير') {
      await handleRemoveEncryption(interaction);
    } else if (interaction.commandName === 'حذف-جميع-التشفيرات') {
      await handleClearAllEncryption(interaction);
    } else if (interaction.commandName === 'عرض-التشفير') {
      await handleShowEncryption(interaction);
    } else if (interaction.commandName === 'تخصيص-واجهة') {
      await handleInterfaceCustomization(interaction);
    } else if (interaction.commandName === 'تخصيص-زر') {
      await handleButtonCustomization(interaction);
    }
  } catch (error) {
    console.error('❌ خطأ في معالجة الأمر:', error);
    await interaction.reply({
      content: '⚠️ حدث خطأ أثناء معالجة الأمر!',
      ephemeral: true
    });
  }
});

// معالجة أمر إنشاء الواجهة
async function handleSetupCommand(interaction) {
  const { title, description, color, imageURL, buttonText, buttonEmoji } = config.interfaceConfig;
  
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description);

  if (imageURL) {
    embed.setImage(imageURL);
  }

  const button = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('encrypt_button')
      .setLabel(buttonText)
      .setStyle(ButtonStyle.Primary)
      .setEmoji(buttonEmoji)
  );

  await interaction.reply({ embeds: [embed], components: [button] });
}

// معالجة أمر إضافة تشفير
async function handleAddEncryption(interaction) {
  if (!interaction.memberPermissions.has('Administrator')) {
    return interaction.reply({
      content: '⚠️ تحتاج إلى صلاحية "مدير" لإضافة قواعد التشفير!',
      ephemeral: true
    });
  }

  const originalChar = interaction.options.getString('الحرف');
  const encryptedChar = interaction.options.getString('البديل');

  config.encryptionRules[originalChar] = encryptedChar;
  await saveConfig();

  await interaction.reply({
    content: `✅ تم إضافة تشفير الحرف "${originalChar}" → "${encryptedChar}"`,
    ephemeral: true
  });
}

// معالجة أمر حذف تشفير
async function handleRemoveEncryption(interaction) {
  if (!interaction.memberPermissions.has('Administrator')) {
    return interaction.reply({
      content: '⚠️ تحتاج إلى صلاحية "مدير" لحذف قواعد التشفير!',
      ephemeral: true
    });
  }

  const charToRemove = interaction.options.getString('الحرف');

  if (config.encryptionRules[charToRemove]) {
    delete config.encryptionRules[charToRemove];
    await saveConfig();
    await interaction.reply({
      content: `✅ تم حذف تشفير الحرف "${charToRemove}"`,
      ephemeral: true
    });
  } else {
    await interaction.reply({
      content: `❌ الحرف "${charToRemove}" غير موجود في قائمة التشفير`,
      ephemeral: true
    });
  }
}

// معالجة أمر حذف جميع التشفيرات
async function handleClearAllEncryption(interaction) {
  if (!interaction.memberPermissions.has('Administrator')) {
    return interaction.reply({
      content: '⚠️ تحتاج إلى صلاحية "مدير" لحذف جميع قواعد التشفير!',
      ephemeral: true
    });
  }

  config.encryptionRules = {};
  await saveConfig();

  await interaction.reply({
    content: '✅ تم حذف جميع قواعد التشفير بنجاح!',
    ephemeral: true
  });
}

// معالجة أمر عرض التشفير
async function handleShowEncryption(interaction) {
  if (Object.keys(config.encryptionRules).length === 0) {
    return interaction.reply({
      content: '⚠️ لا توجد قواعد تشفير مضبوطة بعد!',
      ephemeral: true
    });
  }

  const rulesList = Object.entries(config.encryptionRules)
    .map(([original, encrypted]) => `• ${original} → ${encrypted}`)
    .join('\n');

  const embed = new EmbedBuilder()
    .setColor('#0099FF')
    .setTitle('📜 قائمة قواعد التشفير الحالية')
    .setDescription(rulesList)
    .setFooter({ text: `عدد القواعد: ${Object.keys(config.encryptionRules).length}` });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// معالجة أمر تخصيص الواجهة
async function handleInterfaceCustomization(interaction) {
  if (!interaction.memberPermissions.has('Administrator')) {
    return interaction.reply({
      content: '⚠️ تحتاج إلى صلاحية "مدير" لتخصيص الواجهة!',
      ephemeral: true
    });
  }

  const title = interaction.options.getString('العنوان');
  const description = interaction.options.getString('الوصف');
  const color = interaction.options.getString('اللون');
  const image = interaction.options.getAttachment('الصورة');

  if (title) config.interfaceConfig.title = title;
  if (description) config.interfaceConfig.description = description;
  if (color) config.interfaceConfig.color = color;
  if (image) config.interfaceConfig.imageURL = image.url;

  await saveConfig();

  await interaction.reply({
    content: '✅ تم تحديث إعدادات الواجهة بنجاح!',
    ephemeral: true
  });
}

// معالجة أمر تخصيص الزر
async function handleButtonCustomization(interaction) {
  if (!interaction.memberPermissions.has('Administrator')) {
    return interaction.reply({
      content: '⚠️ تحتاج إلى صلاحية "مدير" لتخصيص الزر!',
      ephemeral: true
    });
  }

  const text = interaction.options.getString('النص');
  const emoji = interaction.options.getString('الايموجي');

  if (text) config.interfaceConfig.buttonText = text;
  if (emoji) config.interfaceConfig.buttonEmoji = emoji;

  await saveConfig();

  await interaction.reply({
    content: '✅ تم تحديث إعدادات الزر بنجاح!',
    ephemeral: true
  });
}

// معالجة الضغط على الأزرار
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId === 'encrypt_button') {
    const modal = new ModalBuilder()
      .setCustomId('encrypt_modal')
      .setTitle('🔐 شفر رسالتك الآن');

    const messageInput = new TextInputBuilder()
      .setCustomId('message_input')
      .setLabel('ما الرسالة التي تريد تشفيرها؟')
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(1000)
      .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(messageInput);
    modal.addComponents(firstActionRow);

    await interaction.showModal(modal);
  }
});

// معالجة إرسال النموذج
client.on('interactionCreate', async interaction => {
  if (!interaction.isModalSubmit()) return;

  if (interaction.customId === 'encrypt_modal') {
    await interaction.deferReply({ ephemeral: true });
    
    const originalMessage = interaction.fields.getTextInputValue('message_input');
    const encryptedMessage = encryptText(originalMessage);

    try {
      await interaction.user.send({
        embeds: [
          new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🔐 رسالتك المشفرة')
            .setDescription(`\`\`\`${encryptedMessage}\`\`\``)
            .setFooter({ text: 'يمكنك نسخ النص أعلاه' })
        ]
      });

      await interaction.editReply({
        content: '✅ تم إرسال الرسالة المشفرة إلى رسائلك الخاصة!',
      });
    } catch (error) {
      console.error('❌ خطأ في إرسال الرسالة:', error);
      await interaction.editReply({
        content: '❌ تعذر إرسال الرسالة إلى الخاص. يرجى التأكد من أنك تسمح برسائل الخاصة من أعضاء السيرفر.',
      });
    }
  }
});

// معالجة الأخطاء الغير معالجة
process.on('unhandledRejection', error => {
  console.error('❌ خطأ غير معالج:', error);
});

// تسجيل الدخول بالتوكن
client.login(env.DISCORD_TOKEN).catch(err => {
  console.error('❌ فشل تسجيل الدخول:', err);
  process.exit(1);
});