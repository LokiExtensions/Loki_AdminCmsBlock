<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Eris;

use Eris\Generator;
use Eris\TestTrait;
use Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml\AbstractCmsMutationTestCase;
use Loki\AdminComponents\UiComponent\FormDefinitionProvider;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\AppIsolation;
use Magento\TestFramework\Fixture\DbIsolation;
use PHPUnit\Framework\TestCase;

#[AppArea('adminhtml')]
#[AppIsolation(true)]
#[DbIsolation(true)]
class ContentPreservationTest extends AbstractCmsMutationTestCase
{
    use TestTrait {
        getTestCaseAttributes as private getErisTestCaseAttributes;
    }

    protected function setUp(): void
    {
        parent::setUp();
        if (!method_exists(TestCase::class, 'name')) {
            self::erisSetupBeforeClass();
            $this->erisSetup();
        }
    }

    public function getTestCaseAttributes(): array
    {
        if (method_exists(TestCase::class, 'name')) {
            return $this->getErisTestCaseAttributes();
        }

        return ['class' => [], 'method' => []];
    }

    public function testGeneratedEditorContentIsNotNormalizedByLokiTitleOnlySaves(): void
    {
        $block = $this->createBlock();
        [$url, $data] = $this->openLokiForm($block);
        $this->limitTo(20);
        $this->forAll(
            Generator\elements('', 'Café', '零', '&amp;', '&quot;', "\n", '<!-- retained -->'),
            Generator\elements(
                '{{media url="wysiwyg/image.jpg"}}',
                '{{config path="general/store_information/name"}}',
                '{{store url="contact"}}'
            ),
            Generator\choose(0, 6)
        )->then(function (string $text, string $directive, int $repeat) use ($block, $url, $data): void {
            $content = '<div data-content-type="text" data-element="main"><p>'
                . str_repeat($text, $repeat) . $directive . '</p></div>';
            $data['content'] = $content;
            $data['title'] = 'Generated editor content ' . $repeat;
            $this->postTo($url, $data);
            self::assertSame($content, $this->reloadBlock((int)$block->getId())->getContent());

            $provider = $this->_objectManager->create(FormDefinitionProvider::class);
            $nextData = $provider->getData('cms_block_form', $block->getId(), 'cms/block');
            self::assertSame($content, $nextData['content']);
            $nextData['title'] = 'Title-only update ' . $repeat;
            $this->postTo($url, $nextData);
            $reloaded = $this->reloadBlock((int)$block->getId());
            self::assertSame($nextData['title'], $reloaded->getTitle());
            self::assertSame($content, $reloaded->getContent());
        });
    }
}
