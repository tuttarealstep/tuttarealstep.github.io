import { readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { defineNuxtModule } from '@nuxt/kit'
import sharp from 'sharp'

/** Derives lighter files from the paintings in public/ during the build, so they never enter the repository. */
export default defineNuxtModule({
  meta: { name: 'build-images' },
  setup(_options, nuxt) {
    const source = join(nuxt.options.rootDir, 'public')

    nuxt.hook('nitro:build:public-assets', async (nitro) => {
      const output = nitro.options.output.publicDir
      const paintings = (await readdir(source)).filter(file => file.endsWith('.webp'))
      await Promise.all([
        sharp(join(source, 'painting.webp')).resize(1200, 630).jpeg({ quality: 88 }).toFile(join(output, 'social.jpg')),
        ...paintings.map(file =>
          sharp(join(source, file)).avif({ quality: 60 }).toFile(join(output, basename(file, '.webp') + '.avif')),
        ),
      ])
    })
  },
})
