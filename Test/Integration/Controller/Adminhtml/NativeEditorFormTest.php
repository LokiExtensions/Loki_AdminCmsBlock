<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml;

use DOMDocument;
use DOMXPath;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\AppIsolation;
use Magento\TestFramework\Fixture\DbIsolation;

#[AppArea('adminhtml')]
#[AppIsolation(true)]
#[DbIsolation(true)]
class NativeEditorFormTest extends AbstractCmsMutationTestCase
{
    public function testContentFieldReceivesTheMagentoWysiwygConfiguration(): void
    {
        $content = '<p>{{config path="general/store_information/name"}}</p>';
        $block = $this->createBlock($content);
        $this->dispatch($this->uri . '/block_id/' . $block->getId());

        $document = new DOMDocument();
        $document->loadHTML((string)$this->getResponse()->getBody(), LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        $fields = (new DOMXPath($document))->query('//*[@data-native-editor][@data-name="content"]');
        self::assertSame(1, $fields->length);
        $config = json_decode($fields->item(0)->getAttribute('data-editor-config'), true, 512, JSON_THROW_ON_ERROR);
        self::assertStringContainsString('wysiwyg', (string)$config['component']);
        self::assertArrayHasKey('wysiwygConfigData', $config);
        self::assertSame('0', $fields->item(0)->getAttribute('data-required'));
        self::assertArrayNotHasKey('required-entry', $config['validation'] ?? []);
        self::assertSame($content, $this->getRenderedFormData()['item']['content']);
    }
}
